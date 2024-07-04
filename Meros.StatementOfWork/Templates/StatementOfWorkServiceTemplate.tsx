import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { StatementOfWorkMessage, StatementOfWorkServiceEntity, StatementOfWorkServiceTemplateEntity } from '../Meros.StatementOfWork';
import { toLite } from '@framework/Signum.Entities';
import { TextBlockLine } from './TextBlock';
import { useForceUpdate } from '@framework/Hooks';

export default function StatementOfWorkServiceTemplate(p: { ctx: TypeContext<StatementOfWorkServiceTemplateEntity> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 },);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.name)} onChange={forceUpdate} />
          <AutoLine ctx={ctx.subCtx(r => r.code)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.ticketPrice)} />
        </div>
      </div>
      {ctx.value.isNew && <div className="alert mt-2 alert-warning">{StatementOfWorkMessage.TheServiceTemplateIsNewPleaseSaveThenYouCanModifyTheTexts.niceToString()}</div>}

      {!ctx.value.isNew && <div className="row mt-3 ">
        <div className="col-sm-6">
          <TextBlockLine ctx={ctx.subCtx(s => s.initialSituation)} origin={toLite(ctx.value)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.initialSituation)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.scopeOfService)} origin={toLite(ctx.value)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.scopeOfService)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.boundary)} origin={toLite(ctx.value)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.boundary)!} name={ctx.value.name} />
        </div>
        <div className="col-sm-6">
          <TextBlockLine ctx={ctx.subCtx(s => s.contribute)} origin={toLite(ctx.value)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.contribute)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.dependencies)} origin={toLite(ctx.value)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.dependencies)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.assumptions)} origin={toLite(ctx.value)} propertyRoute={StatementOfWorkServiceEntity.tryPropertyRoute(s => s.assumptions)!} name={ctx.value.name} />
        </div>
      </div>}
    </div>
  );
}

