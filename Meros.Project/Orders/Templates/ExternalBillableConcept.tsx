import * as React from 'react'
import { AutoLine, EntityLine, TypeContext, FormGroup } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { toNumberFormat } from '@framework/Reflection';
import { useForceUpdate } from '@framework/Hooks';
import { FileLine } from '@extensions/Signum.Files/Files';
import { ExternalBillableConceptEntity, OrderMessage, OrderPositionEntity } from '../Meros.Project.Orders';
import { NumberBox, isDecimalKey } from '@framework/Lines/NumberLine';

export default function ExternalBillableConcept(p: { ctx: TypeContext<ExternalBillableConceptEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns:4 });
  var pricePerHour = Finder.useInDB(ctx.value.orderPosition, OrderPositionEntity.token(op => op.entity.pricePerHour), [ctx.value.orderPosition]);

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
          <AutoLine ctx={ctx.subCtx(w => w.totalHours)} onChange={forceUpdate} />
          <FormGroup ctx={ctx} label={OrderMessage.TotalPrice.niceToString()}>
            {() => <>
              <NumberBox
              validateKey={isDecimalKey}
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
          <AutoLine ctx={ctx.subCtx(w => w.startDate)} />
          <AutoLine ctx={ctx.subCtx(w => w.endDate)} />
          <AutoLine ctx={ctx.subCtx(w => w.billedOn)} />
          <FileLine ctx={ctx.subCtx(w => w.attachment)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(w => w.resource, { labelColumns:2 })} />
    </div>
  );
}

