import React from "react";
import { EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { DomainInitMixin } from "../Meros.PortfolioExt";

export default function DomainInit(p: { ctx: TypeContext<DomainInitMixin> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <EntityTable ctx={ctx.subCtx(a => a.initiationRequestProperties)}
        rowSubContext={ctx => ctx.subCtx({ readOnly: true })}
        avoidFieldSet="h4" viewOnCreate view  
        columns={[
          { property: a => a.shortName },
          { property: a => a.displayName, headerHtmlAttributes: { style: { width: "60%" } } },
          { property: a => a.type },
        ]} />
    </div>
  );
}
