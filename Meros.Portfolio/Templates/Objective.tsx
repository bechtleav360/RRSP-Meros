import React from "react";
import { AutoLine, EntityLine, EntityRepeater, EntityStrip, EntityTable, FontAwesomeIcon, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ChildObjectiveEmbedded, KeyResultEntity, ObjectiveEntity, PortfolioEntity, PortfolioType, ProjectInitiationRequestEntity } from "../Meros.Portfolio";
import { useAPI, useForceUpdate } from "@framework/Hooks";
import { Finder } from "@framework/Finder";
import { ProjectEntity, ProjectType } from "../../Meros.Project/Meros.Project";
import Collapse from 'react-bootstrap/Collapse'
import { FilterOperation, FilterOption, FindOptions } from "@framework/Search";
import { Entity, EntityControlMessage, Lite } from "@framework/Signum.Entities";
import { ColorPaletteMessage } from "@extensions/Signum.Chart/ColorPalette/Signum.Chart.ColorPalette";
import { classes, roundTwoDecimals } from "@framework/Globals";

export default function Objective(p: { ctx: TypeContext<ObjectiveEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const hasWarning = Finder.useInDB<boolean>(ctx.value, ObjectiveEntity.token(o => o.entity).expression("HasWarning"), [ctx.value]);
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


  const [editConfig, setEditConfig] = React.useState<boolean>(p.ctx.value.isNew ?? false);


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
          <AutoLine ctx={ctx.subCtx(a => a.progress)} readOnly
            label={<span>{ObjectiveEntity.nicePropertyName(o => o.progress)}{hasWarning && <FontAwesomeIcon className='ms-1' icon='warning' color='orange' />}</span>}
          />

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

      {isLeafProject != null && <EntityRepeater ctx={ctx.subCtx(a => a.keyResults)} find={false} labelIcon={<a href="#" className={classes("ms-1", "sf-line-button", "sf-find")}
        title={EntityControlMessage.Edit.niceToString()}
        onClick={e => {
          e.preventDefault();
          setEditConfig(!editConfig);
        }}>
        <FontAwesomeIcon icon="edit" size="sm" />
      </a>} avoidFieldSet="h4"
        getComponent={krCtx => <KeyResult ctx={krCtx} scope={p.ctx.value.scope} isLeafProject={isLeafProject} filterObjective={filterObjective} editConfig={editConfig} />} />}
    </div>
  );
}

function KeyResult(p: { ctx: TypeContext<KeyResultEntity>, scope: Lite<Entity> | null, isLeafProject: boolean, filterObjective: FilterOption | undefined, editConfig: boolean }) {

  const [isOpen, setIsOpen] = React.useState<boolean>(() => p.ctx.value.isNew == true || p.isLeafProject || p.ctx.value.newChildObjectiveAdded);

  const ctx = p.ctx;
  const kr = ctx.value;

  const forceUpdate = useForceUpdate();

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
            <div className="flex-fill">
              <AutoLine ctx={ctx.subCtx(kr => kr.title)} readOnly={!p.editConfig} />
            </div>
          </div>
        </div>

        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(kr => kr.weight)} readOnly={!p.editConfig} />
        </div>

        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(kr => kr.progress)} readOnly={!p.isLeafProject} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(kr => kr.targetDate)} readOnly={!p.editConfig} />


        </div>
      </div>
      <div>
        <Collapse in={isOpen}>
          <div>
            <div className="row">
              <div className="col-sm-6">
                <AutoLine ctx={ctx.subCtx(kr => kr.description)} readOnly={!p.editConfig} />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(kr => kr.baseValue)} mandatory={'warning'} onChange={forceUpdate} readOnly={!p.editConfig} />
              </div>

              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(kr => kr.currentValue)}
                  onChange={forceUpdate}
                  extraButtons={() =>
                    kr.baseValue != null &&
                    kr.targetValue != null &&
                    kr.currentValue != null &&
                    <a href="#" className={classes("sf-line-button", "sf-view", "input-group-text")}
                        title={ObjectiveEntity.nicePropertyName(a => a.keyResults[0].element.progress)}
                      onClick={e => {
                        e.preventDefault()
                        kr.progress = roundTwoDecimals(100 * (kr.currentValue! - kr.baseValue!) / (kr.targetValue! - kr.baseValue!)) / 100;
                        kr.modified = true;
                        forceUpdate();
                      }}>
                      <FontAwesomeIcon icon="calculator" />
                    </a>} />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(kr => kr.targetValue)} mandatory={'warning'} onChange={forceUpdate} readOnly={!p.editConfig} />
              </div>
            </div>

            {p.filterObjective && <div className="ms-4"> <EntityTable avoidFieldSet="h5" ctx={ctx.subCtx(kr => kr.childObjectives)} formSize="xs"
              columns={[
                {
                  property: p => p.objective,
                  template: ectx =>
                    <div className='d-flex align-items-center'>
                      <ObjectiveWarning objective={ectx.value.objective} />
                      <div className="flex-fill">
                        <EntityLine ctx={ctx.subCtx(a => a.objective)} formGroupHtmlAttributes={{ style: { flexGrow: 1 } }} findOptions={{
                          queryName: ObjectiveEntity,
                          filterOptions: [p.filterObjective]
                        }} />
                      </div>
                    </div>
                },
                {
                  property: p => p.weight,
                  template: ectx => <AutoLine ctx={ectx.subCtx(a => a.weight)} mandatory readOnly={!p.editConfig} />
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

function ObjectiveWarning(p: { objective: Lite<ObjectiveEntity> }) {
  const hasWarning = Finder.useInDB<boolean>(p.objective, ObjectiveEntity.token(o => o.entity).expression("HasWarning"))
  return hasWarning && <FontAwesomeIcon className='me-3' icon='warning' color='orange' />;
}
