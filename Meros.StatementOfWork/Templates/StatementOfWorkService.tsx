import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, AutoLine } from '@framework/Lines'
import { StatementOfWorkModel, StatementOfWorkServiceEntity, StatementOfWorkServiceTemplateEntity } from '../Meros.StatementOfWork';
import { toLite } from '@framework/Signum.Entities';
import { TextBlockLine } from './TextBlock';
import { useForceUpdate } from '@framework/Hooks';

export default function StatementOfWorkService(p: { ctx: TypeContext<StatementOfWorkServiceEntity> }): React.JSX.Element {

  var ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 },);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.parent)} readOnly />
          <EntityLine ctx={ctx.subCtx(r => r.serviceTemplate)} readOnly />
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.initialSituation)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.initialSituation)!} name={ctx.value.name} />*/}
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.scopeOfService)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.scopeOfService)!} name={ctx.value.name} />*/}
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.boundary)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.boundary)!} name={ctx.value.name} />*/}
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.ticketPrice)} readOnly />
          <AutoLine ctx={ctx.subCtx(r => r.numberOfUsers)} readOnly />
          <AutoLine ctx={ctx.subCtx(r => r.requiredStaff)} readOnly />
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.contribute)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.contribute)!} name={ctx.value.name} />*/}
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.dependencies)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.dependencies)!} name={ctx.value.name} />*/}
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.assumptions)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.assumptions)!} name={ctx.value.name} />*/}
        </div>
      </div>
    </div>
  );
}

