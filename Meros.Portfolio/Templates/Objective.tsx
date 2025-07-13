import React from "react";
import { AutoLine, EntityLine, EntityRepeater, EntityStrip, EntityTable, FontAwesomeIcon, TypeContext } from "../../../Framework/Signum/React/Lines";
import { KeyResultEntity, ObjectiveEntity, PortfolioEntity, ProjectInitiationRequestEntity} from "../Meros.Portfolio";
import { useAPI } from "@framework/Hooks";
import { Finder } from "@framework/Finder";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";
import Collapse from 'react-bootstrap/Collapse'
import { FindOptions } from "@framework/Search";
import { Entity, Lite } from "@framework/Signum.Entities";

export default function Objective(p: { ctx: TypeContext<ObjectiveEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  const isComplexProject = useAPI(async () => !ProjectEntity.isLite(p.ctx.value.scope) ||  await Finder.inDB(p.ctx.value.scope, ProjectEntity.token(a => a.entity.isProgram)),
    [p.ctx.value.scope]);

  const parent = useAPI(async () => {
    if (p.ctx.value.scope == null)
      return "root";

    if (PortfolioEntity.isLite(p.ctx.value.scope))
      return await Finder.inDB(p.ctx.value.scope, PortfolioEntity.token(a => a.entity.parentPortfolio));

    if (ProjectEntity.isLite(p.ctx.value.scope)) {
      var parentProj = await Finder.inDB(p.ctx.value.scope, ProjectEntity.token(a => a.entity.parent));
      if (parentProj != null)
        return parentProj;

      var portfolio = await Finder.inDB(p.ctx.value.scope, ProjectEntity.token(a => a.entity).expression<ProjectInitiationRequestEntity>("ProjectInitiationRequest").append(a => a.portfolio));
      if (portfolio != null)
        return portfolio;

      return "not found";
    }
  },
    [p.ctx.value.scope]);

  const fo: FindOptions = {
    queryName: KeyResultEntity,
    filterOptions: [{ token: KeyResultEntity.token(a => a.objective.entity?.scope), value: parent }],
    columnOptions: [
      { token: KeyResultEntity.token(a => a.title) },
      { token: KeyResultEntity.token(a => a.objective) },
    ],
  };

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
      <AutoLine ctx={ctx.subCtx(a => a.title)} />
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <AutoLine ctx={ctx.subCtx(a => a.otherInformation)} />
      {parent == "not found" ? <div className="text-danger">Parent not found!</div> :
        parent == "root" ? null :
          <EntityStrip ctx={ctx.subCtx(a => a.parentKeyResults)} findOptions={fo} create={false} />
      }
      {isComplexProject && <EntityRepeater ctx={ctx.subCtx(a => a.keyResults)} avoidFieldSet="h4" getComponent={krCtx => <KeyResult ctx={krCtx} scope={p.ctx.value.scope} isComplexProject={isComplexProject} />} />}
    </div>
  );
}

function KeyResult(p: { ctx: TypeContext<KeyResultEntity>, scope: Lite<Entity> | null, isComplexProject: boolean }) {

  const [isOpen, setIsOpen] = React.useState<boolean>(() => p.ctx.value.isNew == true || p.isComplexProject);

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
          <AutoLine ctx={krCtx.subCtx(kr => kr.progress)} readOnly={p.isComplexProject} />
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

            {p.isComplexProject && <EntityTable avoidFieldSet="h5" ctx={krCtx.subCtx(kr => kr.childObjectives)} formSize="xs"
              columns={[
                {
                  property: p => p.objective, template: ectx => <EntityLine ctx={ectx.subCtx(a => a.objective)} findOptions={{
                    queryName: ObjectiveEntity,
                    filterOptions: [
                      //TODO 2nd level protfolio
                      PortfolioEntity.isLite(p.scope) ? { token: ObjectiveEntity.token(a => a.scope).cast(ProjectEntity).expression<ProjectInitiationRequestEntity>("ProjectInitiationRequest").append(a => a.project), value: null } :
                        ProjectEntity.isLite(p.scope) ? { token: ObjectiveEntity.token(a => a.scope).cast(ProjectEntity).append(a => a.parent), value: null } :
                        null
                    ]
                  }} />
                },
                { property: p => p.weight },
              ]}
            />}
          </div>
        </Collapse>
      </div>
    </div>
  );
}
