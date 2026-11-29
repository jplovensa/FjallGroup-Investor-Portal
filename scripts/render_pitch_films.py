"""Render the Fjäll opener and Promised Land films from architectural footage.

Pass an Inter TTF and three source clips (Fjäll homepage, Solara Tide two-bedroom
suite, and the uncaptioned Fjäll City cinematic). Requires FFmpeg and Pillow.
"""
import argparse
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

WIDTH, HEIGHT, FPS = 960, 540, 24
MINT = (211, 242, 202)
WHITE = (248, 249, 241)
INK = (9, 23, 18)
ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "studio" / "media"


def reader(path, start, frames, portrait=False):
    crop = 'crop=iw:iw*9/16:0:ih*.39' if portrait else 'crop=iw:iw*9/16'
    return subprocess.Popen([
        'ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(path), '-an',
        '-vf', f'{crop},scale={WIDTH}:{HEIGHT}:flags=lanczos,fps={FPS}',
        '-frames:v', str(frames), '-f', 'rawvideo', '-pix_fmt', 'rgb24',
        '-threads', '1', '-',
    ], stdout=subprocess.PIPE)


def ease(t):
    return 1 - (1 - max(0, min(1, t))) ** 3


def shade():
    band = Image.new('RGBA', (WIDTH, HEIGHT))
    pixels = band.load()
    for y in range(HEIGHT):
        for x in range(WIDTH):
            left = max(0, 1 - x / (WIDTH * .88))
            base = max(0, (y / HEIGHT - .35) / .65)
            pixels[x, y] = (*INK, int(205 * (1 - (1 - left**1.9) * (1 - .48 * base**1.1))))
    return band


def typography(canvas, time, label, lines, detail, font, opener):
    rise = ease(time / .34)
    x = 59
    y = int((225 if opener else 267) + (1 - rise) * 19)
    ink = ImageDraw.Draw(canvas, 'RGBA')
    title = font(58 if opener else 49, 630)
    ink.line((x, y - 13, x + 30 * rise, y - 13), fill=(*MINT, 255), width=3)
    ink.text((x, y), label.upper(), font=font(17, 660), fill=MINT, anchor='lt')
    for i, line in enumerate(lines):
        ink.text((x, y + 31 + i * (55 if opener else 47)), line, font=title, fill=WHITE, anchor='lt')
    if detail and time >= .3:
        ink.text((x, y + 31 + len(lines) * 47 + 8), detail, font=font(20, 500), fill=WHITE, anchor='lt')


def material_reveal(canvas, samples, time):
    # The two product studies slide together over the moving architectural plate.
    for index, sample in enumerate(samples):
        position = ease((time - index * .13) / .52)
        x = int(557 + index * 155 + (1 - position) * 238)
        y = 134 + index * 88
        canvas.paste(sample, (x, y))


def brand(canvas, logo, time, font):
    rise = ease(time / .33)
    y = int(251 + (1 - rise) * 18)
    canvas.paste(logo, (59, y), logo)
    ink = ImageDraw.Draw(canvas)
    ink.text((58, y + 64), 'Built to repeat.', font=font(58, 630), fill=WHITE, anchor='lt')
    ink.text((WIDTH - 32, HEIGHT - 37), 'FJÄLL DESIGN CONCEPT', font=font(13, 650), fill=MINT, anchor='rt')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('font', 'hero', 'solara', 'city'):
        parser.add_argument(f'--{name}', type=Path, required=True)
    args = parser.parse_args()
    fonts = {}

    def font(size, weight):
        if (size, weight) not in fonts:
            face = ImageFont.truetype(str(args.font), size)
            face.set_variation_by_axes([14, weight])
            fonts[size, weight] = face
        return fonts[size, weight]

    grade = shade()
    logo = Image.open(MEDIA / 'logo.png').convert('RGBA')
    logo.thumbnail((174, 46), Image.Resampling.LANCZOS)
    samples = [
        ImageOps.fit(Image.open(MEDIA / filename).convert('RGB'), (220, 151), method=Image.Resampling.LANCZOS)
        for filename in ('gx100-detail.webp', 'bemmels.webp')
    ]
    # Boundaries are integer frames. The opener is exactly 120 frames.
    opening = [
        (33, args.hero, .1, False, 'Fjäll building systems', ('Engineered', 'components.'), '', 'materials'),
        (41, args.solara, .35, False, 'Fjäll design concept', ('Assembled', 'on site.'), '', None),
        (46, args.hero, 2.55, False, '', (), '', 'brand'),
    ]
    promised = [
        (96, args.solara, .12, False, 'Specify · Solara Tide concept', ('Price the first shell.',), 'Agree drawings, scope and component list.', None),
        (96, args.hero, .38, False, 'Prepare · Fjäll material studies', ('Prepare the parts', 'in Bali.'), 'Use the agreed specification to prepare components.', 'materials'),
        (96, args.solara, 3.05, False, 'Deliver · Solara Tide concept', ('Assemble on site.',), 'Coordinate crews, connections and the installation sequence.', None),
        (112, args.city, 5.05, True, 'Repeat · Illustrative development', ('Take the system', 'to the next site.'), 'Adapt the design. Carry forward what still applies.', None),
    ]
    for name, shots in [('opening-film.mp4', opening), ('promised-land.mp4', promised)]:
        is_opening = shots is opening
        destination = MEDIA / name
        with subprocess.Popen([
            'ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-s', f'{WIDTH}x{HEIGHT}', '-r', str(FPS), '-i', '-', '-an',
            '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'fast', '-crf', '28',
            '-maxrate', '710k', '-bufsize', '1100k', '-g', '48',
            '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(destination),
        ], stdin=subprocess.PIPE) as writer:
            for frames, source, start, portrait, label, lines, detail, effect in shots:
                with reader(source, start, frames, portrait) as clip:
                    for frame in range(frames):
                        data = clip.stdout.read(WIDTH * HEIGHT * 3)
                        if len(data) != WIDTH * HEIGHT * 3:
                            raise RuntimeError(f'{source.name} ended at frame {frame} of {frames}')
                        time = frame / FPS
                        canvas = Image.frombytes('RGB', (WIDTH, HEIGHT), data)
                        canvas.paste(grade, (0, 0), grade)
                        if effect == 'materials':
                            material_reveal(canvas, samples, time)
                        if effect == 'brand':
                            brand(canvas, logo, time, font)
                        else:
                            typography(canvas, time, label, lines, detail, font, is_opening)
                        writer.stdin.write(canvas.tobytes())
                    if clip.wait():
                        raise RuntimeError(f'FFmpeg could not decode {source}')
            writer.stdin.close()
            if writer.wait():
                raise RuntimeError(f'FFmpeg could not encode {destination}')


if __name__ == '__main__':
    main()
