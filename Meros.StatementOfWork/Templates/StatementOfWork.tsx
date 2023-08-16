import * as React from 'react'
import { EntityLine, EntityStrip, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import * as Navigator from '@framework/Navigator'
import { StatementOfWorkEntity, StatementOfWorkServiceEmbedded, StatementOfWorkServiceTemplateEntity, StatementOfWorkTemplateEntity, TextBlockEntity } from '../Meros.StatementOfWork';
import { TextBlockLine } from './TextBlock';
import { toLite } from '@framework/Signum.Entities';
import { API } from '../StatementOfWorkClient';
import { useForceUpdate } from '@framework/Hooks';

export default function StatementOfWork(p: { ctx: TypeContext<StatementOfWorkEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
          <TextBlockLine ctx={ctx.subCtx(s => s.targetGroup)} parent={ctx.value.template} propertyRoute={StatementOfWorkTemplateEntity.tryPropertyRoute(s => s.targetGroup)!} name={ctx.value.name} />
        </div>
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(r => r.customer)} create={false} />
          <TextBlockLine ctx={ctx.subCtx(s => s.areaOfApplication)} parent={ctx.value.template} propertyRoute={StatementOfWorkTemplateEntity.tryPropertyRoute(s => s.areaOfApplication)!} name={ctx.value.name} />
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctx.subCtx(r => r.numberOfUsers)} />
          <TextBlockLine ctx={ctx.subCtx(s => s.confidentiality)} parent={ctx.value.template} propertyRoute={StatementOfWorkTemplateEntity.tryPropertyRoute(s => s.confidentiality)!} name={ctx.value.name} />
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctx.subCtx(r => r.duration)} />
          <EntityLine ctx={ctx.subCtx(r => r.template)} readOnly/>
        </div>
        <EntityTable ctx={ctx.subCtx(s => s.services)} create={false } find={false}
          columns={EntityTable.typedColumns<StatementOfWorkServiceEmbedded>([
            {
              property: s => s.serviceTemplate,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.serviceTemplate)} readOnly />,
              headerHtmlAttributes: { style: { width: "10%" } },
            },
            {
              property: s => s.price,
              template: ectx => ectx.value.serviceTemplate != null && <ValueLine ctx={ ectx.subCtx(s => s.price) } />,
              headerHtmlAttributes: { style: { width: "10%" } },
            },
            {
              property: s => s.numberOfUsers,
              template: ectx => ectx.value.serviceTemplate != null && <ValueLine ctx={ectx.subCtx(s => s.numberOfUsers)} />,
              headerHtmlAttributes: { style: { width: "10%" } },
            },
            {
              property: s => s.initialSituation,
              template: ectx => ectx.value.serviceTemplate != null && <TextBlockLine ctx={ectx.subCtx(s => s.initialSituation)} parent={ectx.value.serviceTemplate}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.initialSituation)!} name={ctx.value.name} />
            },
            {
              property: s => s.scopeOfService,
              template: ectx => ectx.value.serviceTemplate != null && <TextBlockLine ctx={ectx.subCtx(s => s.scopeOfService)} parent={ectx.value.serviceTemplate}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.scopeOfService)!} name={ctx.value.name} />
            },
            {
              property: s => s.boundary,
              template: ectx => ectx.value.serviceTemplate != null && <TextBlockLine ctx={ectx.subCtx(s => s.boundary)} parent={ectx.value.serviceTemplate}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.boundary)!} name={ctx.value.name} />
            },
            {
              property: s => s.contribute,
              template: ectx => ectx.value.serviceTemplate != null && <TextBlockLine ctx={ectx.subCtx(s => s.contribute)} parent={ectx.value.serviceTemplate}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.contribute)!} name={ctx.value.name} />
            },
            {
              property: s => s.dependencies,
              template: ectx => ectx.value.serviceTemplate != null && <TextBlockLine ctx={ectx.subCtx(s => s.dependencies)} parent={ectx.value.serviceTemplate}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.dependencies)!} name={ctx.value.name} />
            },
            {
              property: s => s.assumptions,
              template: ectx => ectx.value.serviceTemplate != null && <TextBlockLine ctx={ectx.subCtx(s => s.assumptions)} parent={ectx.value.serviceTemplate}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.assumptions)!} name={ctx.value.name} />
            },
          ])} />
      </div>

    </div>
  );
}

