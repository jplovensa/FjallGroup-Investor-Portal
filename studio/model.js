export const reserve = 0.5;
export const shell = Object.freeze({
  area: 50,
  price: 300,
  cost: 210,
  deposit: 90,
  productionReceipt: 120,
  handoverReceipt: 90,
  orderPayment: 115.5,
  fabricationPayment: 63,
  handoverPayment: 31.5,
});

export function cashSchedule(late = false) {
  const steps = [
    { id: 'order', label: 'Order', name: 'Deposit and procurement', received: shell.deposit, paid: shell.orderPayment },
    { id: 'fabrication', label: 'Month +1', name: 'Fabrication', received: 0, paid: shell.fabricationPayment },
    { id: 'production', label: 'Month +2', name: 'Production milestone', received: late ? 0 : shell.productionReceipt, paid: 0 },
    { id: 'handover', label: 'Handover', name: 'Handover · month +3', received: shell.handoverReceipt, paid: shell.handoverPayment },
  ];
  if (late) {
    steps.push({ id: 'collection', label: 'Month +4', name: 'Delayed collection', received: shell.productionReceipt, paid: 0 });
  }
  let balance = 0;
  return steps.map(step => {
    balance += step.received - step.paid;
    return { ...step, balance };
  });
}

export const scenarios = Object.freeze([
  { id: 'base', label: 'Base', handovers: 60, revenue: 18, ebitda: 3.96, cash: 3.41, note: '60 handovers at a 30% gross margin. The modelled cash floor remains above the reserve.' },
  { id: 'stretch', label: 'Stretch', handovers: 110, revenue: 33, ebitda: 8.31, cash: 3.23, note: '110 handovers at a 32% gross margin. This pace requires capacity for up to 36 orders in progress.' },
  { id: 'downside', label: 'Downside', handovers: 110, revenue: 31.35, ebitda: 5.59, cash: 0.22, note: 'The model combines a 5% lower price, 25% gross margin and later receipts. Month-end cash falls Rp280M below the reserve.' },
]);
