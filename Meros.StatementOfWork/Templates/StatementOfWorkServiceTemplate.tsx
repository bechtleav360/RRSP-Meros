import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines'
import { StatementOfWorkServiceEntity, StatementOfWorkServiceTemplateEntity } from '../Meros.StatementOfWork';
import { toLite } from '@framework/Signum.Entities';
import { TextBlockLine } from './TextBlock';
import { useForceUpdate } from '@framework/Hooks';

export default function StatementOfWorkServiceTemplate(p: { ctx: TypeContext<StatementOfWorkServiceTemplateEntity> }) {

  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 },);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.name)} onChange={forceUpdate} />
          <TextBlockLine ctx={ctx.subCtx(s => s.initialSituation)} origin={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.initialSituation)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.scopeOfService)} origin={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.scopeOfService)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.boundary)} origin={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.boundary)!} name={ctx.value.name} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.code)} />
          <ValueLine ctx={ctx.subCtx(r => r.ticketPrice)} />
          <TextBlockLine ctx={ctx.subCtx(s => s.contribute)} origin={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.contribute)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.dependencies)} origin={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.dependencies)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.assumptions)} origin={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.assumptions)!} name={ctx.value.name} />
        </div>
      </div>
    </div>
  );
}

