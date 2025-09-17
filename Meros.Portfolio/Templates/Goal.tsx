import React from "react";
import { AutoLine, EntityLine, EntityRepeater, EntityStrip, EntityTable, FontAwesomeIcon, NumberLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { InitiationRequestEntity, GoalEntity } from "../Meros.Portfolio";
import { useAPI, useForceUpdate } from "@framework/Hooks";
import { Finder } from "@framework/Finder";
import { DomainRoleEntity, IDomainEntity, PortfolioEntity, ProgramEntity, ProjectEntity, ProjectPortfolioMixin, ProjectProgramMixin } from "../../Meros.Project/Meros.Project";
import Collapse from 'react-bootstrap/Collapse'
import { FilterOperation, FilterOption, FindOptions } from "@framework/Search";
import { Entity, EntityControlMessage, Lite } from "@framework/Signum.Entities";
import { ColorPaletteMessage } from "@extensions/Signum.Chart/ColorPalette/Signum.Chart.ColorPalette";
import { classes, roundTwoDecimals } from "@framework/Globals";
import { QueryTokenString } from "@framework/Reflection";

export default function Goal(p: { ctx: TypeContext<GoalEntity> }): React.JSX.Element {

  const domain = p.ctx.value.domain;
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const initRequestInfo = useAPI(async () => InitiationRequestEntity.isLite(domain) ?
    await Finder.inDBMany(domain, {
      type: InitiationRequestEntity.token(a => a.entity.type),
      program: InitiationRequestEntity.token(a => a.entity.assignedProgram),
      portfolio: InitiationRequestEntity.token(a => a.entity.portfolio),
    }) : null,
    [domain]);

  const portfolioInfo = useAPI(async () => PortfolioEntity.isLite(domain) ?
    await Finder.inDBMany(domain, {
      type: PortfolioEntity.token(a => a.entity.type),
      parentPortfolio: PortfolioEntity.token(a => a.entity.parentPortfolio),
    }) : null,
    [domain]);

  const projectInfo = useAPI(async () => ProjectEntity.isLite(domain) ?
    await Finder.inDBMany(domain, {
      portfolio: ProjectEntity.token(a => a.entity).mixin(ProjectPortfolioMixin).append(a => a.portfolio),
      program: ProjectEntity.token(a => a.entity).mixin(ProjectProgramMixin).append(a => a.program),
    }) : null,
    [domain]);

  const programInfo = useAPI(async () => ProgramEntity.isLite(domain) ?
    await Finder.inDBMany(domain, {
      portfolio: ProgramEntity.token(a => a.entity.portfolio),
    }) : null,
    [domain]);


  const parent = domain == null ? "root" :
    PortfolioEntity.isLite(domain) ? portfolioInfo?.parentPortfolio :
      ProgramEntity.isLite(domain) ? programInfo?.portfolio :
        ProjectEntity.isLite(domain) ? projectInfo?.portfolio ?? projectInfo?.program :
          InitiationRequestEntity.isLite(domain) ?
            (initRequestInfo == undefined ? undefined :
              initRequestInfo.type == "ProjectInsideProgram" ? initRequestInfo?.program : initRequestInfo?.portfolio) :
            "error";

  const isLeafProject = (
    ProjectEntity.isLite(domain) ? true :
      InitiationRequestEntity.isLite(domain) ? (initRequestInfo == undefined ? undefined : initRequestInfo.type != "Program") :
        false);


  var filterObjective: QueryTokenString<Lite<IDomainEntity> | null>[] =
    PortfolioEntity.isLite(domain) ?
      [
        GoalEntity.token(a => a.domain!.entity).cast(PortfolioEntity).append(a => a.parentPortfolio),
        GoalEntity.token(a => a.domain!.entity).cast(ProgramEntity).append(a => a.portfolio),
        GoalEntity.token(a => a.domain!.entity).cast(ProjectEntity).mixin(ProjectPortfolioMixin).append(a => a.portfolio),
        GoalEntity.token(a => a.domain!.entity).cast(InitiationRequestEntity).append(a => a.portfolio)
      ] :

      ProgramEntity.isLite(domain) ?
        [
          GoalEntity.token(a => a.domain!.entity).cast(ProjectEntity).mixin(ProjectProgramMixin).append(a => a.program),
        ] :

        InitiationRequestEntity.isLite(domain) && initRequestInfo && initRequestInfo.type == "Program" ?
          [
            GoalEntity.token(a => a.domain!.entity).cast(InitiationRequestEntity).append(a => a.parentProgramInitiationRequest)
          ] :

          [];


  const [editConfig, setEditConfig] = React.useState<boolean>(p.ctx.value.isNew ?? false);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.domain)} readOnly />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.acceptedBy)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.deadline)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-9">
          <AutoLine ctx={ctx.subCtx(a => a.title)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.progress)} readOnly={p.ctx.value.childGoals.length > 0} />

        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(a => a.description)} />

      <AutoLine ctx={ctx.subCtx(a => a.otherInformation)} />

      {parent != "root" && <EntityStrip ctx={ctx.subCtx(a => a.parentGoals)} findOptions={{
        queryName: GoalEntity,
        filterOptions: [{ token: GoalEntity.token(a => a.entity.domain), value: parent }],
        columnOptions: [
          { token: GoalEntity.token(a => a.title) },
        ],
      }} create={false} />}

      {isLeafProject != null && <EntityTable ctx={ctx.subCtx(a => a.childGoals)} readOnly={!editConfig}
        labelIcon={<a href="#" className={classes("ms-1", "sf-line-button", "sf-find")}
          title={EntityControlMessage.Edit.niceToString()}
          onClick={e => {
            e.preventDefault();
            setEditConfig(!editConfig);
          }}>
          <FontAwesomeIcon icon="edit" size="sm" />
        </a>}

        columns={[
          {
            property: a => a.goal, template: ectx => <EntityLine ctx={ectx.subCtx(a => a.goal)} findOptions={{
              queryName: GoalEntity,
              filterOptions: [{
                groupOperation: "Or",
                filters: (filterObjective ?? []).map(t => ({ token: t, operation: "EqualTo", value: p.ctx.value }))
              }]
            }} />
          },
          { property: a => a.weight, template: ectx => <NumberLine ctx={ectx.subCtx(a => a.weight)} valueHtmlAttributes={{ placeholder: "1" }} /> },
        ]}
      />
      }
    </div>
  );
}
