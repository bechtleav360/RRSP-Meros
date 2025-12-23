import React from "react";
import { AutoLine, ColorLine, EntityLine, EntityStrip, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectPlanEntity, ProjectWorkPackageEntity, WorkPackageMessage } from "../Meros.PlanningProject.WorkPackage";
import { MultiFileLine, FileLine } from "../../../../Framework/Extensions/Signum.Files/Files";
import HtmlEditorLine from "../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine";
import { Finder } from "../../../../Framework/Signum/React/Finder";
import { useForceUpdate } from "../../../../Framework/Signum/React/Hooks";
import { RiskEntity } from "../../../Meros.Risk/Meros.Risk";
import { PlanningRoleEntity } from "../../Base/Meros.PlanningProject.Base";
import { RequirementEntity, DeliverableEntity } from "../../PSC/Meros.PlanningProject.PSC";
import { DateTime } from 'luxon'
import { Navigator } from '@framework/Navigator'
import { CreatedTask } from "../../TaskManagement/TaskManagementClient";

interface SprintInfo {
  id: number | null;
  name: string;
}

export default function ProjectWorkPackage(p: { ctx: TypeContext<ProjectWorkPackageEntity> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();

  const project = Finder.useInDB(p.ctx.value.projectPlan, ProjectPlanEntity.token(pp => pp.project));
  const hasChild = Finder.useInDB(p.ctx.value, ProjectWorkPackageEntity.token(wp => wp.entity).expression("HasChild"));

  var projectPlan = Navigator.useFetchEntity(ProjectPlanEntity, p.ctx.value.projectPlan.id, undefined, [p.ctx.value.projectPlan]);

  var sprints = React.useMemo(() => {
    if (projectPlan == null)
      return [];
    var start = projectPlan.startDate ? DateTime.fromISO(projectPlan.startDate) : DateTime.now();
    var end = projectPlan.endDate ? DateTime.fromISO(projectPlan.endDate) : DateTime.now().plus({ 'year': 1 });
    var list: SprintInfo[] = [{ id: null, name: " - " }];
    var sn = 1;
    while (start < end) {
      var sprintEnd = start.plus({ week: projectPlan.weeksPerSprint }).minus({ day: 1 });
      list.push({ id: sn, name: WorkPackageMessage.Sprint0From1To2.niceToString(sn, start.toLocaleString(), sprintEnd.toLocaleString()) });
      start = sprintEnd.plus({ day: 1 });
      sn++;
    };
    return list;
  }, [projectPlan]);

  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  
  return (
    <div>
      <div className="row">
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectWorkPackageEntity.nicePropertyName(r => r.id)} readOnly />
        </div>
        <div className="col-sm-10">
          <AutoLine ctx={ctx.subCtx(r => r.title)} readOnly={ctx.value.milestone ? true : undefined} helpText={<CreatedTask entity={ctx.value} />} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(g => g.parent)}
            itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{
              queryName: ProjectWorkPackageEntity,
              orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                { token: ProjectWorkPackageEntity.token(g => g.projectPlan), value: ctx.value.projectPlan, frozen: true },
                { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
              ]
            }}
          />
          <AutoLine ctx={ctx.subCtx(wp => wp.startDate)} readOnly={hasChild || ctx.value.milestone ? true : undefined}
            helpText={<AutoLine ctx={ctx.subCtx(wp => wp.waitingDuration, { formGroupStyle: 'LabelColumns', labelColumns: 6})} readOnly={hasChild ? true : undefined} />}
          />
          <AutoLine ctx={ctx.subCtx(wp => wp.endDate)} readOnly={hasChild ? true : undefined} />
          
          {/*<FormGroup ctx={ctx.subCtx(wp => wp.sprintNumber)} >*/}
          {/*  {inputId =>*/}
          {/*    <DropdownList*/}
          {/*      id={inputId}*/}
          {/*      className={classes(ctx.formControlClass)}*/}
          {/*      data={sprints}*/}
          {/*      dataKey={'id'}*/}
          {/*      textField='name'*/}
          {/*      defaultValue={ctx.value.sprintNumber ? sprints?.single(sp => sp.id == ctx.value.sprintNumber).name : undefined}*/}
          {/*      onChange={value => {*/}
          {/*        if (typeof value != 'string') {*/}
          {/*          ctx.value.sprintNumber = value.id;*/}
          {/*          ctx.value.modified = true;*/}
          {/*          forceUpdate();*/}
          {/*        }*/}
          {/*      }}*/}
          {/*    />}*/}
          {/*</FormGroup>*/}
          {/*<AutoLine ctx={ctx.subCtx(wp => wp.weekNumber)} onChange={e => {*/}
          {/*  if (ctx.value.weekNumber && configuration?.weeksPerSprint && ctx.value.weekNumber > configuration.weeksPerSprint)*/}
          {/*    ctx.value.weekNumber = configuration.weeksPerSprint;*/}
          {/*  forceUpdate();*/}
          {/*}} />*/}
          <AutoLine ctx={ctx.subCtx(wp => wp.minimumEffort)} readOnly={hasChild || ctx.value.milestone ? true : undefined} />
          <AutoLine ctx={ctx.subCtx(wp => wp.riskDrivenEffort)} readOnly={hasChild || ctx.value.milestone  ? true : undefined} />
          <AutoLine ctx={ctx.subCtx(wp => wp.plannedEffort)} readOnly />
          <AutoLine ctx={ctx.subCtx(wp => wp.progress)} readOnly={hasChild ? true : undefined} />
          <EntityStrip ctx={ctx.subCtx(wp => wp.prerequisites)} vertical
            onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: ProjectWorkPackageEntity,
              orderOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectWorkPackageEntity.token(wp => wp.projectPlan), value: ctx.value.projectPlan, frozen: true },
                { token: ProjectWorkPackageEntity.token(wp => wp.entity).expression("Children").notAny(), value: ctx.value, frozen: true },
                { token: ProjectWorkPackageEntity.token(wp => wp.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }}
          />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(wp => wp.type)} readOnly={ctx.value.milestone ? true : undefined} />
          <ColorLine ctx={ctx.subCtx(wp => wp.color)} />
          <EntityLine ctx={ctx.subCtx(wp => wp.assignedTo)}
            create
            readOnly={hasChild ? true : undefined}
            itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(wp => wp.project), value: project, frozen: true }] }}
          />
          <EntityStrip ctx={ctx.subCtx(wp => wp.requirements)} vertical
            onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: RequirementEntity,
              orderOptions: [{ token: RequirementEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: RequirementEntity.token(wp => wp.domain), value: project, frozen: true },
                { token: RequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }}
          />
          <AutoLine ctx={ctx.subCtx(wp => wp.status)} readOnly />
          <EntityStrip ctx={ctx.subCtx(wp => wp.deliverables)} vertical
            onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: DeliverableEntity,
              orderOptions: [{ token: DeliverableEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: DeliverableEntity.token(wp => wp.domain), value: project, frozen: true },
                { token: DeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }}
          />
          <EntityStrip ctx={ctx.subCtx(wp => wp.risks)} vertical
            create
            onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: RiskEntity,
              filterOptions: [
                { token: RiskEntity.token(wp => wp.domain), value: project, frozen: true },
              ]
            }}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <MultiFileLine ctx={ctx.subCtx(cr => cr.attachments)} readOnly={ctx.readOnly ? true : undefined} />
        </div>
        <div className="col-sm-6">
          <FileLine ctx={ctx.subCtx(cr => cr.generatedFile)} readOnly />
        </div>
      </div>

      <HtmlEditorLine ctx={ctx.subCtx(wp => wp.description)}
        readOnly={ctx.value.milestone ? true : undefined}
        small
        toolbarButtons={() => null}
        htmlAttributes={{ style: { minHeight: 140 } }}
      />
      <HtmlEditorLine ctx={ctx.subCtx(wp => wp.purpose)}
        small
        toolbarButtons={() => null}
        htmlAttributes={{ style: { minHeight: 140 } }}
      />
    </div>
  );
}
