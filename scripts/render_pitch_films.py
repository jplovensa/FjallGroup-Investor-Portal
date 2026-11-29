"""Compose the two Fjäll assembly films after render_shell_assembly.py.

Usage: python scripts/render_pitch_films.py /path/to/frames /path/to/Inter.ttf
Requires Pillow and FFmpeg.
"""
from functools import lru_cache
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess

from PIL import Image, ImageDraw, ImageFont

MEDIA = Path(__file__).resolve().parents[1] / 'studio' / 'media'
WIDTH, HEIGHT, FPS = 960, 540, 24
MINT = (207, 239, 195)
WHITE = (247, 249, 242)

# Timestamps in output frames and studio-render frames, respectively.
OPENING_CUES = [
    (0, 0, '', ('A building system', 'made in Bali.'), ''),
    (33, 60, '', ('From panels', 'to a shell.'), ''),
    (84, 145, '', ('Built to repeat.',), ''),
    (120, 152, '', (), ''),
]
VISION_CUES = [
    (0, 0, '01 / Set the layout', ('Specify the shell.',), 'Start with the plan, openings and component list.'),
    (84, 58, '02 / GX-100 wall panels', ('Prepare the parts.',), 'Make components to the agreed specification.'),
    (168, 106, '03 / Close the building envelope', ('Assemble on site.',), 'Coordinate the structure, glazing and roof.'),
    (252, 154, '04 / Take the system to the next site', ('Adapt and repeat.',), 'Carry forward the parts of the design that still apply.'),
    (360, 215, '', (), ''),
]


def make_grade():
    image = Image.new('RGBA', (WIDTH, HEIGHT))
    for x in range(WIDTH):
        t = max(0, 1 - x / (WIDTH * .57))
        ImageDraw.Draw(image).line((x, 0, x, HEIGHT), fill=(9, 21, 16, round(157*t*t)))
    return image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames', type=Path)
    parser.add_argument('font', type=Path)
    options = parser.parse_args()

    @lru_cache
    def font(size, weight):
        face = ImageFont.truetype(str(options.font), size)
        face.set_variation_by_axes([14, weight])
        return face

    @lru_cache(maxsize=4)
    def source(frame):
        return Image.open(clean_frames / f'{frame+1:04d}.png').convert('RGB')

    grade = make_grade()
    logo = Image.open(MEDIA / 'logo.png').convert('RGBA')
    logo.thumbnail((148, 45), Image.Resampling.LANCZOS)

    def frame_image(i, cues, opening):
        start, stop = next((a,b) for a,b in zip(cues,cues[1:]) if a[0] <= i < b[0])
        offset = i - start[0]
        fraction = offset / (stop[0] - start[0])
        position = start[1] + (stop[1] - start[1]) * fraction
        low = int(position)
        high = min(215, low + 1)
        canvas = Image.blend(source(low), source(high), position - low) if high != low else source(low).copy()
        canvas.paste(grade, (0,0), grade)
        rise = 1 - (1 - min(1, offset / 8)) ** 3
        x, y = 49, int((106 if opening else 104) + (1-rise) * 13)
        label, lines, description = start[2:]
        writer = ImageDraw.Draw(canvas)
        writer.line((x, y, x+27*rise, y), fill=MINT, width=2)
        if opening and start[0] == 84:
            canvas.paste(logo, (x,y+13), logo)
            y += 50
        elif label:
            writer.text((x,y+14),label.upper(),font=font(13,620),fill=MINT,anchor='lt')
            y += 18
        else:
            y += 2
        for row,line in enumerate(lines):
            writer.text((x,y+22+row*45),line,font=font(46 if opening else 43,630),fill=WHITE,anchor='lt')
        if description:
            writer.text((x,y+77),description,font=font(14,500),fill=WHITE,anchor='lt')
        if not opening:
            writer.text((56,474),'FJÄLL GROUP  /  ILLUSTRATIVE ASSEMBLY',font=font(12,610),fill=MINT,anchor='lt')
        return canvas

    with TemporaryDirectory(prefix='fjall-denoised-') as directory:
        clean_frames = Path(directory)
        subprocess.run([
            'ffmpeg', '-y', '-v', 'error', '-filter_threads', '5',
            '-framerate', '18', '-i', str(options.frames / '%04d.png'),
            '-vf', 'nlmeans=s=5.5:p=3:r=9,hqdn3d=2.5:2.5:3:3', '-start_number', '1',
            '-threads', '2', str(clean_frames / '%04d.png'),
        ], check=True)
        for name,cues in [('opening-film',OPENING_CUES),('promised-land',VISION_CUES)]:
            destination = MEDIA / f'{name}.mp4'
            with subprocess.Popen([
                'ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24',
                '-s',f'{WIDTH}x{HEIGHT}','-r',str(FPS),'-i','-','-an',
                '-c:v','libx264','-threads','4','-profile:v','main',
                '-preset','fast','-crf','22','-maxrate','720k','-bufsize','1000k',
                '-g','24','-pix_fmt','yuv420p','-movflags','+faststart',str(destination),
            ], stdin=subprocess.PIPE) as writer:
                for i in range(cues[-1][0]):
                    writer.stdin.write(frame_image(i,cues,name=='opening-film').tobytes())
                writer.stdin.close()
                if writer.wait():
                    raise RuntimeError(f'FFmpeg could not encode {destination}')
        source(147).save(MEDIA/'assembly-poster.webp', quality=85)



if __name__ == '__main__':
    main()
