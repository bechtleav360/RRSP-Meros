import * as React from 'react'
import { classes } from '@framework/Globals';

export default function StackedProgressBar(p: {
  maxValue: number | null,
  values: ProgressValue[],
  maxTitle?: string,
  height?: number,
  className?: string;
}): React.JSX.Element {
  var defaultHeight = p.height ?? 13;
  var sumValues = p.values.sum(v => v.backgroundValue)
  var maxValue = Math.max(p.maxValue ?? 0, sumValues);
  if (maxValue == 0)
    maxValue = 1;

  return (
    <div className={classes("progress", p.className)} style={{ height: `${defaultHeight}px` }} title={p.maxTitle}>
      {p.values.map((v, i) => <RenderValue key={i} value={v} maxValue={maxValue} sumValues={sumValues} />)}
    </div >
  );
}

interface ProgressValue {
  color: string;
  backgroundValue: number;
  backgroundTitle ?: string;
  forgroundValue ?: number;
  forgroundTitle ?: string;
  forgroundOnClick ?: () => void;
  backgroundOnClick ?: () => void;
}

function RenderValue(p: {value: ProgressValue, maxValue: number, sumValues: number}) {
  var v = p.value;
  var color = p.maxValue > p.sumValues ? v.color : "#ffc107";
  return (
    <>
      {v.forgroundValue != null && <div
        tabIndex={0}
        className={classes("progress-bar", v.forgroundOnClick != null ? "sf-pointer" : "")}
        role="progressbar"
        style={{ backgroundColor: color, width: `${v.forgroundValue! * 100 / p.maxValue}%`, opacity: 1 }}
        title={v.forgroundTitle}
        onClick={v.forgroundOnClick}
      ></div>}
      {v.backgroundValue > 0 && <div
        tabIndex={0}
        className={classes("progress-bar", v.backgroundOnClick != null ? "sf-pointer" : "")}
        role="progressbar"
        style={{ backgroundColor: color, width: `${(v.backgroundValue - (v.forgroundValue ?? 0)) * 100 / p.maxValue}%`, opacity: .5 }}
        title={v.backgroundTitle}
        onClick={v.backgroundOnClick}
      ></div>}
    </>
  )
}
