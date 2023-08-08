import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { ServiceTemplateEntity } from '../Meros.StatementOfWork';
import TextBlockLine from './TextBlock';
import { toLite } from '@framework/Signum.Entities';

export default function ServiceTemplate(p: { ctx: TypeContext<ServiceTemplateEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.parent)} readOnly />
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.price)} />
        </div>
      </div>
      {<>
        <TextBlockLine ctx={ctx.subCtx(r => r.initialSituation)} parent={toLite(ctx.value)} propertyRoute={ServiceTemplateEntity.tryPropertyRoute(s => s.initialSituation)!} name={ctx.value.name} />
        <TextBlockLine ctx={ctx.subCtx(r => r.scopeOfService)} parent={toLite(ctx.value)} propertyRoute={ServiceTemplateEntity.tryPropertyRoute(s => s.scopeOfService)!} name={ctx.value.name} />
        <TextBlockLine ctx={ctx.subCtx(r => r.boundary)} parent={toLite(ctx.value)} propertyRoute={ServiceTemplateEntity.tryPropertyRoute(s => s.boundary)!} name={ctx.value.name} />
        <TextBlockLine ctx={ctx.subCtx(r => r.contribute)} parent={toLite(ctx.value)} propertyRoute={ServiceTemplateEntity.tryPropertyRoute(s => s.contribute)!} name={ctx.value.name} />
        <TextBlockLine ctx={ctx.subCtx(r => r.dependencies)} parent={toLite(ctx.value)} propertyRoute={ServiceTemplateEntity.tryPropertyRoute(s => s.dependencies)!} name={ctx.value.name} />
        <TextBlockLine ctx={ctx.subCtx(r => r.assumptions)} parent={toLite(ctx.value)} propertyRoute={ServiceTemplateEntity.tryPropertyRoute(s => s.assumptions)!} name={ctx.value.name} />
      </>}
    </div>
  );
}

