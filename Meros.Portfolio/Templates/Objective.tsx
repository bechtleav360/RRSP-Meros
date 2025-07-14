import React from "react";
import { AutoLine, EntityLine, EntityRepeater, EntityStrip, EntityTable, FontAwesomeIcon, TypeContext } from "../../../Framework/Signum/React/Lines";
import { KeyResultEntity, ObjectiveEntity, PortfolioEntity, PortfolioType, ProjectInitiationRequestEntity } from "../Meros.Portfolio";
import { useAPI } from "@framework/Hooks";
import { Finder } from "@framework/Finder";
import { ProjectEntity, ProjectType } from "../../Meros.Project/Meros.Project";
import Collapse from 'react-bootstrap/Collapse'
import { FilterOperation, FilterOption, FindOptions } from "@framework/Search";
import { Entity, Lite } from "@framework/Signum.Entities";

export default function Objective(p: { ctx: TypeContext<ObjectiveEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  const projectInitInfo = useAPI(async () => ProjectInitiationRequestEntity.isLite(p.ctx.value.scope) ?
    await Finder.inDBMany(p.ctx.value.scope, {
      type: ProjectInitiationRequestEntity.token(a => a.entity.type),
      program: ProjectInitiationRequestEntity.token(a => a.entity.program),
      portfolio: ProjectInitiationRequestEntity.token(a => a.entity.portfolio),
    }) : null,
    [p.ctx.value.scope]);

  const portfolioInfo = useAPI(async () => PortfolioEntity.isLite(p.ctx.value.scope) ?
    await Finder.inDBMany(p.ctx.value.scope, {
      type: PortfolioEntity.token(a => a.entity.type),
      parentPortfolio: PortfolioEntity.token(a => a.entity.parentPortfolio),
    }) : null,
    [p.ctx.value.scope]);

  const parent = p.ctx.value.scope == null ? "root" :
    PortfolioEntity.isLite(p.ctx.value.scope) ? portfolioInfo?.parentPortfolio :
      ProjectInitiationRequestEntity.isLite(p.ctx.value.scope) ?
        (projectInitInfo == undefined ? undefined :
          projectInitInfo.type == "ProjectInsideProgram" ? projectInitInfo?.program : projectInitInfo?.portfolio) :
        "error";


  const isLeafProject = ProjectInitiationRequestEntity.isLite(p.ctx.value.scope) &&
    (projectInitInfo == undefined ? undefined :
      projectInitInfo.type != "Program");



  var filterObjective: FilterOption | undefined =
    PortfolioEntity.isLite(p.ctx.value.scope) ?

      (portfolioInfo == undefined ? undefined :
        portfolioInfo.type == "SuperPortfolio" ? { token: ObjectiveEntity.token(a => a.scope).cast(PortfolioEntity).append(a => a.parentPortfolio), value: p.ctx.value.scope } :
          portfolioInfo.type == "Portfolio" ? { token: ObjectiveEntity.token(a => a.scope).cast(ProjectInitiationRequestEntity).append(a => a.portfolio), value: p.ctx.value.scope } :
            undefined) :

      ProjectInitiationRequestEntity.isLite(p.ctx.value.scope) ?

        (projectInitInfo == undefined ? undefined :
          projectInitInfo.type == "Program" ? { token: ObjectiveEntity.token(a => a.scope).cast(ProjectInitiationRequestEntity).append(a => a.program), value: p.ctx.value.scope } :
            undefined) :

        undefined;

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.scope)} readOnly />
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
          <AutoLine ctx={ctx.subCtx(a => a.progress)} readOnly />

        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <AutoLine ctx={ctx.subCtx(a => a.otherInformation)} />
      {parent != "root" && <EntityStrip ctx={ctx.subCtx(a => a.parentKeyResults)} findOptions={{
        queryName: KeyResultEntity,
        filterOptions: [{ token: KeyResultEntity.token(a => a.objective.entity?.scope), value: parent }],
        columnOptions: [
          { token: KeyResultEntity.token(a => a.title) },
          { token: KeyResultEntity.token(a => a.objective) },
        ],
      }} create={false} />}

      {isLeafProject != null && <EntityRepeater ctx={ctx.subCtx(a => a.keyResults)} avoidFieldSet="h4" getComponent={krCtx => <KeyResult ctx={krCtx} scope={p.ctx.value.scope} isLeafProject={isLeafProject} filterObjective={filterObjective} />} />}
    </div>
  );
}

function KeyResult(p: { ctx: TypeContext<KeyResultEntity>, scope: Lite<Entity> | null, isLeafProject: boolean, filterObjective: FilterOption | undefined }) {

  const [isOpen, setIsOpen] = React.useState<boolean>(() => p.ctx.value.isNew == true || p.isLeafProject);

  const krCtx = p.ctx;

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <div className="d-flex">
            <a href="#" onClick={e => {
              e.preventDefault();
              setIsOpen(!isOpen);
            }}>
              <FontAwesomeIcon icon={"chevron-right"} className="me-3 fs-4" style={{
                transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                transition: 'transform 0.3s ease',
                marginTop: "26px"
              }} />
            </a>

            <AutoLine ctx={krCtx.subCtx(kr => kr.title)} />
          </div>
        </div>

        <div className="col-sm-2">
          <AutoLine ctx={krCtx.subCtx(kr => kr.weight)} />
        </div>

        <div className="col-sm-2">
          <AutoLine ctx={krCtx.subCtx(kr => kr.progress)} readOnly={!p.isLeafProject} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={krCtx.subCtx(kr => kr.targetDate)} />


        </div>
      </div>
      <div>
        <Collapse in={isOpen}>
          <div>
            <div className="row">
              <div className="col-sm-6">
                <AutoLine ctx={krCtx.subCtx(kr => kr.description)} />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={krCtx.subCtx(kr => kr.baseValue)} mandatory={'warning'} />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={krCtx.subCtx(kr => kr.targetValue)} mandatory={'warning'} />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={krCtx.subCtx(kr => kr.currentValue)} />
              </div>
            </div>

            {p.filterObjective && <div className="ms-4"> <EntityTable avoidFieldSet="h5" ctx={krCtx.subCtx(kr => kr.childObjectives)} formSize="xs"
              columns={[
                {
                  property: p => p.objective,
                  template: ectx => <EntityLine ctx={ectx.subCtx(a => a.objective)} findOptions={{
                    queryName: ObjectiveEntity,
                    filterOptions: [
                      p.filterObjective
                    ]
                  }} />
                },
                {
                  property: p => p.weight,
                  template: ectx => <AutoLine ctx={ectx.subCtx(a => a.weight)} mandatory />
                },
              ]}
            />
            </div>
            }
          </div>
        </Collapse>
      </div>
    </div>
  );
}
