import React from "react";
import { SearchValueLine } from "@framework/Search";
import { UserAssetMessage } from "@extensions/Signum.UserAssets/Signum.UserAssets";
import { useForceUpdate } from "@framework/Hooks";
import { InitiationRequestPropertyEntity } from "../Meros.PortfolioExt.InitiationRequest";
import { AutoLine, EntityTable, TypeContext } from "@framework/Lines";

export default function InitiationRequestProperty(p: { ctx: TypeContext<InitiationRequestPropertyEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctx2 = p.ctx.subCtx({ labelColumns: 5 });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(a => a.parent)} readOnly />
      <AutoLine ctx={ctx.subCtx(a => a.shortName)} />
      <AutoLine ctx={ctx.subCtx(a => a.displayName)} />
      <AutoLine ctx={ctx.subCtx(a => a.helpText)} />
      <AutoLine ctx={ctx.subCtx(a => a.isMandatory)} />
      <AutoLine ctx={ctx.subCtx(a => a.type)} onChange={forceUpdate}  />

      {(ctx.value.type == "Text") &&
        <AutoLine ctx={ctx.subCtx(a => a.placeholder)} />
      }
      {(ctx.value.type == "Select" || ctx.value.type == "MultiSelect") &&
        <EntityTable ctx={ctx.subCtx(a => a.options)} avoidFieldSet="h4" columns={[
          { property: a => a.displayName },
        ]} />
      }
    </div>
  );
}
