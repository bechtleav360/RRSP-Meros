import * as React from 'react'
import { ValueLine, EntityLine, TypeContext, FormGroup } from '@framework/Lines'
import { useInDB } from '@framework/Finder';
import { isDecimal, NumericTextBox } from '@framework/Lines/ValueLine';
import { toNumberFormat } from '@framework/Reflection';
import { useForceUpdate } from '@framework/Hooks';
import { FileLine } from '@extensions/Signum.Files/Files';
import { ExternalBillableConceptEntity, OrderMessage, OrderPositionEntity } from '../../Orders/Meros.WorkLogs.Orders';

export default function ExternalBillableConcept(p: { ctx: TypeContext<ExternalBillableConceptEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns:4 });
  var pricePerHour = useInDB(ctx.value.orderPosition, OrderPositionEntity.token(op => op.entity.pricePerHour), [ctx.value.orderPosition]);

  function handleTotalPriceChange(val: number | null) {
    if (val && pricePerHour) {
      ctx.value.totalHours = val / pricePerHour;
      ctx.value.modified = true;
      forceUpdate();
    }
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.orderPosition)} readOnly />
          <ValueLine ctx={ctx.subCtx(w => w.totalHours)} onChange={forceUpdate} />
          <FormGroup ctx={ctx} label={OrderMessage.TotalPrice.niceToString()}>
            {() => <>
              <NumericTextBox
              validateKey={isDecimal}
              formControlClass="form-control form-control-xs"
              readonly={ctx.readOnly || !pricePerHour}
              format={toNumberFormat("N2")}
              value={(ctx.value.totalHours ?? 0) * (pricePerHour ?? 0)}
              onChange={handleTotalPriceChange}
              />
              <small style={{ color: "gray" }}>{OrderMessage.TotalPriceIsCalculatedBasedOn0.niceToString(pricePerHour ?? 0)}</small>
            </>}
          </FormGroup>
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(w => w.startDate)} />
          <ValueLine ctx={ctx.subCtx(w => w.endDate)} />
          <ValueLine ctx={ctx.subCtx(w => w.billedOn)} />
          <FileLine ctx={ctx.subCtx(w => w.attachment)} />
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(w => w.resource, { labelColumns:2 })} />
    </div>
  );
}

