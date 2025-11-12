import React from "react";
import { AutoLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { DomainInitMixin, InitiationRequestEntity, InitiationRequestPropertyEntity } from "../Meros.PortfolioExt";
import { SearchValueLine } from "@framework/Search";
import { PortfolioEntity, ProgramEntity, ProjectEntity } from "../../Meros.Project/Meros.Project";
import { UserAssetMessage } from "@extensions/Signum.UserAssets/Signum.UserAssets";
import { useForceUpdate } from "@framework/Hooks";

export default function InitiationRequestProperty(p: { ctx: TypeContext<InitiationRequestPropertyEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctx2 = p.ctx.subCtx({ labelColumns: 5 });
  const forceUpdate = useForceUpdate();
  return (
    <div>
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

      {!ctx.value.isNew &&
        <div className="mt-4">
          <h4>
            {UserAssetMessage.UsedBy.niceToString()}
          </h4>
          <div className="row">
            <div className="col-sm-6">
              <SearchValueLine ctx={ctx2} findOptions={{
                queryName: PortfolioEntity,
                filterOptions: [{ token: PortfolioEntity.token(a => a.entity).mixin(DomainInitMixin).append(a => a.initiationRequestProperties).any(), value: ctx.value }]
              }} />
              <SearchValueLine ctx={ctx2}
                label={<span>{InitiationRequestEntity.nicePluralName()} ({PortfolioEntity.niceName()})</span>}
                findOptions={{
                queryName: InitiationRequestEntity,
                filterOptions: [
                  { token: InitiationRequestEntity.token(a => a.entity.customProperties).any().append(a => a.property), value: ctx.value },
                  { token: InitiationRequestEntity.token(a => a.entity.parentDomain).cast(PortfolioEntity), operation: "DistinctTo" },
                ]
              }} />
            </div>
            <div className="col-sm-6">
              <SearchValueLine ctx={ctx2} findOptions={{
                queryName: ProgramEntity,
                filterOptions: [{ token: ProgramEntity.token(a => a.entity).mixin(DomainInitMixin).append(a => a.initiationRequestProperties).any(), value: ctx.value }]
              }} />
              <SearchValueLine ctx={ctx2}
                label={<span>{InitiationRequestEntity.nicePluralName()} ({ProgramEntity.niceName()})</span>}
                findOptions={{
                queryName: InitiationRequestEntity,
                filterOptions: [
                  { token: InitiationRequestEntity.token(a => a.entity.customProperties).any().append(a => a.property), value: ctx.value },
                  { token: InitiationRequestEntity.token(a => a.entity.parentDomain).cast(ProgramEntity), operation: "DistinctTo" },
                ]
              }} />
            </div>
          </div>
        </div>
      }
    </div>
  );
}
