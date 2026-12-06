// Text fields keep Gboard's decimal comma intact instead of dropping it.
export function decimal(value) {
  const text = String(value).trim();
  return /^(?:[0-9]+|[0-9]*[.,][0-9]+)$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

// Keep full-precision metric values while displaying rounded measurements.
// Only a changed field replaces its canonical value.
export function readMeasurements(fields, units, previous) {
  const sameHeight = previous && ['height', 'feet', 'inches'].every(key => fields[key] === previous.fields[key]);
  const sameWeight = previous && fields.weight === previous.fields.weight;
  let height = sameHeight ? previous.height : units === 'us'
    ? (decimal(fields.feet) * 12 + decimal(fields.inches)) * 2.54 : decimal(fields.height);
  let weight = sameWeight ? previous.weight : decimal(fields.weight) / (units === 'us' ? 2.2046226218 : 1);
  if (units === 'us') {
    if (height >= 99.87 && height < 100) height = 100;
    if (height > 250 && height <= 250.13) height = 250;
    if (weight >= 29.97 && weight < 30) weight = 30;
    if (weight > 300 && weight <= 300.03) weight = 300;
  }
  return { height, weight };
}
