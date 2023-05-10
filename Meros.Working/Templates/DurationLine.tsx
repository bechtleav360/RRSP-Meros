import * as React from 'react'
import { TypeContext, FormGroup, FormControlReadonly } from '@framework/Lines'
import '../Board/board.css'
import { TimeTextBox, isNumber } from '@framework/Lines/ValueLine';
import { Duration } from 'luxon';
import { classes, } from '@framework/Globals';

export default function DurationLine(p: { ctx: TypeContext<number | null | undefined>, label?: string, mandatory?: boolean, onChange?: () => void}): JSX.Element {

  const format = "h:mm";

  function handleOnChange(txt: string | null | undefined) {

    p.ctx.value = txt == null ? null :
      Duration.fromISOTime(txt).as("minutes");

    p.onChange && p.onChange();
  }

  const duration = p.ctx.value == null ? null : Duration.fromObject({ minutes: p.ctx.value });

  const mandatory = p.mandatory ?? p.ctx.propertyRoute?.member?.type.isNotNullable;

  return (
    <FormGroup ctx={p.ctx} label={p.label}>
      {inputId => <div className={p.ctx.inputGroupClass}>
        {p.ctx.readOnly ?
          <FormControlReadonly id={inputId} ctx={p.ctx} className={"numeric"}>
            {duration && durationSmartFormat(duration)}
          </FormControlReadonly> :
          <TimeTextBox onChange={handleOnChange} value={duration?.toISOTime() || null} durationFormat={format} validateKey={isDuration} formControlClass={classes(p.ctx.formControlClass, duration == null && mandatory && "sf-mandatory")} />
        }
        <span className={p.ctx.readonlyAsPlainText ? undefined : "input-group-text"}>hrs</span>
      </div>}
    </FormGroup>
  );
}

function isDuration(e: React.KeyboardEvent<any>): boolean {
  const c = e.keyCode;
  return isNumber(e) || e.key == ":";
}

export function durationSmartFormat(val: Duration): string | null {
  var str = val.toFormat("h:mm", { floor: false });

  if (str.after(":").contains("."))
    return str.before(":") + ":" + Math.round(parseFloat(str.after(":"))).toString().padStart(2, "0");

  return str;
}

export function hoursToDuration(val: number | null | undefined): string | null {
  if (val == null)
    return null;

  var str = Duration.fromObject({ hour: val });

  return durationSmartFormat(str);
}
