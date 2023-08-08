import * as React from 'react'
import { EntityLine, EntityStrip, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import * as Navigator from '@framework/Navigator'
import { ServiceTemplateEntity, StatementOfWorkTemplateEntity, TextBlockEntity } from '../Meros.StatementOfWork';
import TextBlockLine from './TextBlock';
import { toLite } from '@framework/Signum.Entities';
import { API } from '../StatementOfWorkClient';
import { useForceUpdate } from '@framework/Hooks';

export default function StatementOfWorkTemplate(p: { ctx: TypeContext<StatementOfWorkTemplateEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.template)} />
        </div>
        {<>
          <EntityLine ctx={ctx.subCtx(r => r.targetGroup)} />
          <EntityLine ctx={ctx.subCtx(r => r.areaOfApplication)} />
          <EntityLine ctx={ctx.subCtx(r => r.confidentiality)} />

          <EntityTable ctx={ctx.subCtx(s => s.services)} create find={false} columns={EntityTable.typedColumns<ServiceTemplateEntity>([
            {
              property: s => s.name,
              template: ectx => <ValueLine ctx={ectx.subCtx(s => s.name)} onChange={forceUpdate} />
            },
            {
              property: s => s.initialSituation,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.initialSituation)}
                readOnly={ectx.value.name == null || undefined}
                create
                onCreate={() => {
                  return API.getPropertyRoute(ServiceTemplateEntity.tryPropertyRoute(s => s.initialSituation)!).then(pr => {
                    if (!pr)
                      return;
                    return Navigator.view(TextBlockEntity.New({ name: ectx.value.name, property: pr }));
                  });
                }}
              />
            },
            {
              property: s => s.scopeOfService,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.scopeOfService)}/>
            },
            {
              property: s => s.boundary,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.boundary)} />
            },
            {
              property: s => s.contribute,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.contribute)}/>
            },
            {
              property: s => s.dependencies,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.dependencies)} />
            },
            {
              property: s => s.assumptions,
              template: ectx => <EntityLine ctx={ectx.subCtx(s => s.assumptions)} />
            },
            {
              property: s => s.price,
              template: ectx => <ValueLine ctx={ectx.subCtx(s => s.price)} />,
              headerHtmlAttributes: { style: { width: "10%" } },
            }
          ])} />


        </>}
      </div>

    </div>
  );
}

