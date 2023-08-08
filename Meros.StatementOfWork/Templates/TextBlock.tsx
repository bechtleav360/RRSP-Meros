import * as React from 'react'
import { EntityLine, PropertyRoute, TypeContext, ValueLine } from '@framework/Lines'
import { TextBlockEntity } from '../Meros.StatementOfWork';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { Entity, Lite } from '@framework/Signum.Entities';
import { PropertyRouteEntity } from '@framework/Signum.Basics';
import { API } from '../StatementOfWorkClient';
import { useForceUpdate } from '@framework/Hooks';

export default function TextBlockLine(p: { ctx: TypeContext<TextBlockEntity>, parent: Lite<Entity>, propertyRoute: PropertyRoute, name: string }) {

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();

  return (
     <div>
      <div className="row">
        <div className="col-sm-6">
          {ctx && ctx.value && <ValueLine ctx={ctx.subCtx(r => r.name)} readOnly />}
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.parent)} readOnly />
          <EntityLine ctx={ctx.subCtx(r => r.property)} readOnly />
        </div>
      </div>
      <HtmlEditorLine ctx={ctx.subCtx(r => r.text)} />
    </div>
  );
}
