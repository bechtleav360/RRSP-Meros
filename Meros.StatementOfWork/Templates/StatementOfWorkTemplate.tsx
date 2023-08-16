import * as React from 'react'
import { EntityLine, EntityStrip, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import * as Navigator from '@framework/Navigator'
import { StatementOfWorkEntity, StatementOfWorkServiceTemplateEntity, StatementOfWorkTemplateEntity, TextBlockEntity } from '../Meros.StatementOfWork';
import { TextBlockLine } from './TextBlock';
import { toLite } from '@framework/Signum.Entities';
import { API } from '../StatementOfWorkClient';
import { useForceUpdate } from '@framework/Hooks';
import { SearchControl } from '@framework/Search';

export default function StatementOfWorkTemplate(p: { ctx: TypeContext<StatementOfWorkTemplateEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  debugger;
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.name)} onChange={forceUpdate} />
          <EntityLine ctx={ctx.subCtx(r => r.wordTemplate)} />
        </div>
        <div className="col-sm-6">
          <TextBlockLine ctx={ctx.subCtx(s => s.targetGroup)} parent={ctx.value.isNew ? null : toLite(ctx.value)} readOnly={!ctx.value.name}
              propertyRoute={StatementOfWorkTemplateEntity.tryPropertyRoute(s => s.targetGroup)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.areaOfApplication)} parent={ctx.value.isNew ? null : toLite(ctx.value)} readOnly={!ctx.value.name}
              propertyRoute={StatementOfWorkTemplateEntity.tryPropertyRoute(s => s.areaOfApplication)!} name={ctx.value.name} />
          <TextBlockLine ctx={ctx.subCtx(s => s.confidentiality)} parent={ctx.value.isNew ? null : toLite(ctx.value)} readOnly={!ctx.value.name}
            propertyRoute={StatementOfWorkTemplateEntity.tryPropertyRoute(s => s.confidentiality)!} name={ctx.value.name} />
        </div>
        <EntityTable ctx={ctx.subCtx(s => s.services)} create find={false}
            columns={EntityTable.typedColumns<StatementOfWorkServiceTemplateEntity>([
            {
              property: s => s.name,
              template: ectx => <ValueLine ctx={ectx.subCtx(s => s.name)} onChange={forceUpdate} />,
              headerHtmlAttributes: { style: { width: "20%" } },
            },
            {
              property: s => s.price,
              template: ectx => <ValueLine ctx={ectx.subCtx(s => s.price)} />,
              headerHtmlAttributes: { style: { width: "10%" } },
            },
            {
              property: s => s.initialSituation,
              template: ectx => <TextBlockLine ctx={ectx.subCtx(s => s.initialSituation)} parent={ectx.value.isNew ? null : toLite(ectx.value)} readOnly={!ectx.value.name}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.initialSituation)!} name={ectx.value.name} />
            },
            {
              property: s => s.scopeOfService,
              template: ectx => <TextBlockLine ctx={ectx.subCtx(s => s.scopeOfService)} parent={ectx.value.isNew ? null : toLite(ectx.value)} readOnly={!ectx.value.name}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.scopeOfService)!} name={ectx.value.name} />
            },
            {
              property: s => s.boundary,
              template: ectx => <TextBlockLine ctx={ectx.subCtx(s => s.boundary)} parent={ectx.value.isNew ? null : toLite(ectx.value)} readOnly={!ectx.value.name}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.boundary)!} name={ectx.value.name} />
            },
            {
              property: s => s.contribute,
              template: ectx => <TextBlockLine ctx={ectx.subCtx(s => s.contribute)} parent={ectx.value.isNew ? null : toLite(ectx.value)} readOnly={!ectx.value.name}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.contribute)!} name={ectx.value.name} />
            },
            {
              property: s => s.dependencies,
              template: ectx => <TextBlockLine ctx={ectx.subCtx(s => s.dependencies)} parent={ectx.value.isNew ? null : toLite(ectx.value)} readOnly={!ectx.value.name}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.dependencies)!} name={ectx.value.name} />
            },
            {
              property: s => s.assumptions,
              template: ectx => <TextBlockLine ctx={ectx.subCtx(s => s.assumptions)} parent={ectx.value.isNew ? null : toLite(ectx.value)} readOnly={!ectx.value.name}
                propertyRoute={StatementOfWorkServiceTemplateEntity.tryPropertyRoute(s => s.assumptions)!} name={ectx.value.name} />
            },
            ])} />

        {!ctx.value.isNew &&
          <fieldset>
            <legend>{StatementOfWorkEntity.nicePluralName()}</legend>
            <SearchControl ctx={ctx} findOptions={{
              queryName: StatementOfWorkEntity,
              filterOptions: [{ token: StatementOfWorkEntity.token(sow => sow.template), value: ctx.value }]
            }} />
          </fieldset>
        }
      </div>

    </div>
  );
}

