import * as React from 'react'
import { AutoLine, EntityLine, TypeContext, EntityTable, EntityCombo, EnumLine, CheckboxLine, TextAreaLine } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator'
import { FileLine } from '@extensions/Signum.Files/Files';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import ProgressBar from '@framework/Components/ProgressBar';
import { SearchValueLine } from '@framework/Search';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { toNumberFormat } from '@framework/Reflection';
import { getToString, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { ProjectStatusReportEntity, ProjectStatusReportMessage, RiskOrIssueEmbedded, MilestoneEmbedded, CompletedActivityEmbedded, NextActivityEmbedded, PendingDecisionEmbedded, ConsumedTimeStatisticsEmbedded, ConsumedCostStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded } from '../Meros.ProjectStatusReport';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { ExternalProjectMemberEntity, IProjectMember, ProjectEntity, ProjectMemberEntity, ProjectProgressType } from '../../Meros.Project/Meros.Project';
import { OrderPositionEntity, OrderPositionState, OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar';

export default function ProjectStatusReport(p: { ctx: TypeContext<ProjectStatusReportEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  var responsibles = useAPI(() => getResponsibles(ctx.value.project), []);

  return (
    <div>
      <div className="row" >
        <div className="col-sm-6 text-start">
          <PreviousProjectStatusReport psr={ctx.value} />
        </div>
        <div className="col-sm-6 text-end">
          <NextProjectStatusReport psr={ctx.value} />
        </div>
      </div>
      <div className="row bg-light" >
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(p => p.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(p => p.reportDate)} />
          <EntityCombo ctx={ctx.subCtx(w => w.customer)} findOptions={{
            queryName: CustomerEntity,
            filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value.project }]
          }} onChange={forceUpdate} />
        </div>
        {(ctx.value.consumedTime || ctx.value.consumedCost) && <div className="col-sm-6">
          <ConsumedTime ctx={ctx.subCtx(p => p.consumedTime)} />
          <br />
          {ctx.value.consumedCost && < ConsumedCost ctx={ctx.subCtx(p => p.consumedCost!)} />}
        </div>}
        <div className="col-sm-3">
          <FileLine ctx={ctx.subCtx(p => p.generatedFile)} readOnly hideIfNull />
          <SearchValueLine ctx={ctx}
            findOptions={{
              queryName: OrderPositionEntity,
              includeDefaultFilters: false,
              filterOptions: [
                { token: OrderPositionEntity.token(a => a.order.entity!.projects).any(), value: ctx.value.project },
                { token: OrderPositionEntity.token(a => a.order.entity?.customer), value: ctx.value.customer },
                { token: OrderPositionEntity.token(a => a.state), value: OrderPositionState.value("Active") },
                !ctx.value.includeNonBillableOrderPositions ? { token: OrderPositionEntity.token(a => a.entity.type), value: OrderPositionType.value('Billable') } : undefined,
              ],
            }}
          />
          <CheckboxLine ctx={ctx.subCtx(p => p.addOrderPositionsToReport)} inlineCheckbox={'block'} />
          <CheckboxLine ctx={ctx.subCtx(p => p.includeNonBillableOrderPositions)} inlineCheckbox={'block'} onChange={forceUpdate} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-3">
          <fieldset>
            <legend>{ProjectStatusReportMessage.ProjectStatusOverview.niceToString()}</legend>
            <fieldset>
              <legend>{ProjectStatusReportEntity.nicePropertyName(a => a.lastOverallProgress)}</legend>
              <OveralProgress ctx={ctx.subCtx(p => p.lastOverallProgress, { readOnly: true })} />
            </fieldset>
            <fieldset>
              <legend>{ProjectStatusReportEntity.nicePropertyName(a => a.overallProgress)}</legend>
              <OveralProgress ctx={ctx.subCtx(p => p.overallProgress)} />
            </fieldset>
          </fieldset>
        </div>
        <div className="col-sm-9">
          <fieldset>
            <legend>{ProjectStatusReportMessage.KeyProjectIndicators.niceToString()}</legend>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{ProjectStatusReportMessage.KeyIndicator.niceToString()}</th>
                  <th scope="col">{ProjectStatusReportEntity.nicePropertyName(a => a.budget.lastStatus)}</th>
                  <th scope="col" style={{ minWidth: "76px" }}>{ProjectStatusReportEntity.nicePropertyName(a => a.budget.status)}</th>
                  <th scope="col">{ProjectStatusReportEntity.nicePropertyName(a => a.budget.comment)}</th>
                </tr>
              </thead>
              <tbody>
                <KeyIndicator ctx={ctx.subCtx(p => p.budget)} />
                <KeyIndicator ctx={ctx.subCtx(p => p.scope)} />
                <KeyIndicator ctx={ctx.subCtx(p => p.timeLine)} />
                <KeyIndicator ctx={ctx.subCtx(p => p.resources)} />
                <KeyIndicator ctx={ctx.subCtx(p => p.risksAndIssues)} />
                <KeyIndicator ctx={ctx.subCtx(p => p.dependencies)} />
              </tbody>
            </table>
          </fieldset>
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.topRisksAndIssues)}
            label={<span>
              {ProjectStatusReportEntity.nicePropertyName(sr => sr.topRisksAndIssues)}
              {Options.RiskLink?.(ctx)}
            </span>}
            columns={[
              {
                property: p => p.type,
                template: (ectx, row) => <EnumLine ctx={ectx.subCtx(p => p.type)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "15%" } },
              },
              {
                property: p => p.riskOrIssue,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.riskOrIssue)} />,
                headerHtmlAttributes: { style: { width: "45%" } },
              },
              {
                property: p => p.mitigationMeasure,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.mitigationMeasure)} />,
                headerHtmlAttributes: { style: { width: "40%" } },
              },
            ]}
          />
        </div>
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.recentMilestones)}
            label={<span>
              {ProjectStatusReportEntity.nicePropertyName(sr => sr.recentMilestones)}
              {Options.MilestoneLink?.(ctx) }              
            </span>}

            columns={[
              {
                property: p => p.milestone,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.milestone)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "60%" } },
              },
              {
                property: p => p.targetDate,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.targetDate)} />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
              {
                property: p => p.actualDate,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.actualDate)} />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
            ]}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.lastImportantActivities)}
            columns={[
              {
                property: p => p.activity,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.activity)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.completedOn,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.completedOn)} />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ]}
          />
        </div>
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.nextImportantActivities)}
            label={<span>
              {ProjectStatusReportEntity.nicePropertyName(sr => sr.nextImportantActivities)}
              {Options.NextActivitiesLink?.(ctx)}
            </span>}
            columns={[
              {
                property: p => p.activity,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.activity)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.targetDate,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.targetDate)} />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ]}
          />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(p => p.pendingDecisions)}
        label={<span>
          {ProjectStatusReportEntity.nicePropertyName(sr => sr.pendingDecisions)}
          {Options.PendingDecsisionLink?.(ctx)}
        </span>}
        columns={[
          {
            property: p => p.description,
            template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.description)} initiallyFocused />,
            headerHtmlAttributes: { style: { width: "30%" } },
          },
          {
            property: p => p.responsible,
            template: (ectx, row) => <EntityCombo ctx={ectx.subCtx(p => p.responsible)} data={responsibles ?? []} toStringFromData />,
            headerHtmlAttributes: { style: { width: "20%" } },
          },
          {
            property: p => p.date,
            template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.date)} />,
            headerHtmlAttributes: { style: { width: "20%" } },
          },
          {
            property: p => p.comment,
            template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.comment)} />,
            headerHtmlAttributes: { style: { width: "30%" } },
          },
        ]}
      />
    </div>
  );
}

function ConsumedTime(p: { ctx: TypeContext<ConsumedTimeStatisticsEmbedded> }) {
  var ctx = p.ctx;
  return (
    <>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.billedTime)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.consumedTime)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.maxTime)} readOnly />
        </div>
      </div>
      <StackedProgressBar  maxValue={ctx.value.maxTime} values={[{ forgroundValue: ctx.value.billedTime, backgroundValue: ctx.value.consumedTime, color: "primary" }]}
      />
    </>
  );
}

function ConsumedCost(p: { ctx: TypeContext<ConsumedCostStatisticsEmbedded> }) {
  var ctx = p.ctx;
  return (
    <>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.billedCost)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.consumedCost)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.maxCost)} readOnly />
        </div>
      </div>
      <StackedProgressBar  maxValue={ctx.value.maxCost} values={[{ forgroundValue: ctx.value.billedCost, backgroundValue: ctx.value.consumedCost, color: "success" }]} />
    </>
  );
}

function OveralProgress(p: { ctx: TypeContext<ProjectOverallProgressEmbedded> }) {
  var ctx = p.ctx;
  return (
    <div data-property-path={ctx.propertyPath}>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(p => p.progress)} />
        </div>
        <div className="col-sm-6 ">
          {ctx.readOnly ?
            <label>
              {ProjectStatusReportEntity.nicePropertyName(a => a.overallProgress.status)}
              <div className="rounded-circle mt-1"
                style={{
                  width: "20px",
                  height: "20px",
                  backgroundColor: getStatusColor(ctx.value.status)
                }}
              />
            </label> :
            <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} />
          }
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(p => p.comment)} />
    </div>
  );
}

function KeyIndicator(p: { ctx: TypeContext<ProjectProgressStatusEmbedded> }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "None" });
  return (
    <tr>
      <th scope="row" style={{ whiteSpace: "nowrap" }}>{ctx.niceName()}</th>
      <td style={{ verticalAlign: "middle" }}> <div className="rounded-circle"
        style={{
          width: "20px",
          height: "20px",
          backgroundColor: getStatusColor(ctx.value.lastStatus)
        }}
      /> </td>
      <td> <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} /> </td>
      <td> <AutoLine ctx={ctx.subCtx(p => p.comment)} /> </td>
    </tr>
  );
}

function getStatusColor(status: ProjectProgressType | undefined): string {
  return status == "Ok" ? "#6BB700" :
    status == "Warning" ? "#FFAA44" :
      status == "Danger" ? "#E4032E" : "white"
}

interface ColorCircleProps extends React.HTMLAttributes<HTMLDivElement> {
  status: ProjectProgressType | undefined;
}

export function ColorCircle({status, ...props} : ColorCircleProps ): React.JSX.Element {

  return (<div className="rounded-circle" {...props}
    style={{
      width: "20px",
      height: "20px",
      marginLeft: "auto",
      marginRight: "auto",
      backgroundColor: getStatusColor(status)
    }}
  />);

}

export function KeyIndicatorCell(p: { cell: ProjectProgressStatusEmbedded }): React.JSX.Element {
  return (
    <OverlayTrigger
      placement={"bottom-end"}
      overlay={
        <Tooltip >
          < div >
            {p.cell.comment || ProjectStatusReportMessage.NoComment.niceToString()}
          </div>
        </Tooltip>
      }>
      <div style={{ display: "inline-block", color: getStatusColor(p.cell.status) }}><FontAwesomeIcon icon={p.cell.comment ? "circle-info" : "circle"} /></div>
    </OverlayTrigger>
  );
}

export function OverallProgressCell(p: { cell: ProjectOverallProgressEmbedded }): React.JSX.Element {
  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          < div >
            {p.cell.comment || ProjectStatusReportMessage.NoComment.niceToString()}
          </div>
        </Tooltip>
      }>
      <div style={{ display: "inline-flex", alignItems: "center" }}>
        <div style={{ color: getStatusColor(p.cell.status), marginRight: "4px" }}><FontAwesomeIcon icon="circle" /></div>
        <ProgressBar value={p.cell.progress} showPercentageInMessage="P0"
          containerHtmlAttributes={{ style: { width: "100px", height: "13px" } }}
          progressHtmlAttributes={{ style: { fontSize: "10px", backgroundColor: getStatusColor(p.cell.status) } }}
        />
      </div>
    </OverlayTrigger>
  );
}

export function ConsumedTimeCell(p: { cell: ConsumedTimeStatisticsEmbedded }): React.JSX.Element {
  var numFormat = toNumberFormat("#,");
  
  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          <div style={{ color: 'black' }}> 
            {<table className="table table-sm bg-light m-0">
              <tbody>
                <tr>
                  <td className="text-cell">{ProjectStatusReportEntity.nicePropertyName(a => a.consumedTime.maxTime)}</td>
                  <td className="numeric-cell">{p.cell.maxTime == null ? " - " : numFormat.format(p.cell.maxTime) + " hrs"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{ProjectStatusReportEntity.nicePropertyName(a => a.consumedTime.consumedTime)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.consumedTime) + " hrs"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{ProjectStatusReportEntity.nicePropertyName(a => a.consumedTime.billedTime)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.billedTime) + " hrs"}</td>
                </tr>
              </tbody>
            </table>}
          </div>
        </Tooltip>
      }>
      <div>
        <StackedProgressBar maxValue={p.cell.maxTime} values={[{ forgroundValue: p.cell.billedTime, backgroundValue: p.cell.consumedTime, color: "primary" }]} />
      </div>
    </OverlayTrigger>
  );
}

export function ConsumedCostCell(p: { cell: ConsumedCostStatisticsEmbedded }): React.JSX.Element {

  var numFormat = toNumberFormat("c");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          <div style={{ color: 'black' }}> 
            <table className="table table-sm bg-light m-0">
              <tbody>
                <tr>
                  <td className="text-cell">{ProjectStatusReportEntity.nicePropertyName(a => a.consumedCost!.maxCost)}</td>
                  <td className="numeric-cell">{p.cell.maxCost == null ? " - " : numFormat.format(p.cell.maxCost) + " €"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{ProjectStatusReportEntity.nicePropertyName(a => a.consumedCost!.consumedCost)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.consumedCost) + " €"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{ProjectStatusReportEntity.nicePropertyName(a => a.consumedCost!.billedCost)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.billedCost) + " €"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Tooltip>
      }>
      <div>
        <StackedProgressBar maxValue={p.cell.maxCost} values={[{ forgroundValue: p.cell.billedCost, backgroundValue: p.cell.consumedCost, color: "success" }]} />
      </div>
    </OverlayTrigger>
  );
}

export function NextProjectStatusReport(p: { psr: ProjectStatusReportEntity }): React.JSX.Element | null {

  const nextPSR = Finder.useQuery(p.psr.isNew ? null : {
    queryName: ProjectStatusReportEntity,
    filterOptions: [
      { token: ProjectStatusReportEntity.token(a => a.project), value: p.psr.project },
      { token: ProjectStatusReportEntity.token(a => a.customer), value: p.psr.customer },
      { token: ProjectStatusReportEntity.token(a => a.reportDate), operation: 'GreaterThan', value: p.psr.reportDate }
    ],
    orderOptions: [{ token: ProjectStatusReportEntity.token(a => a.reportDate), orderType: "Ascending" }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (nextPSR == null || nextPSR.rows.length == 0)
    return null;

  var lite = nextPSR.rows[0].entity!;
  return <a href={Navigator.navigateRoute(lite)} target="_blank"><strong>{ProjectStatusReportMessage.Next.niceToString()}</strong> </a>
}

export function PreviousProjectStatusReport(p: { psr: ProjectStatusReportEntity }): React.JSX.Element | null {

  const previousPSR = Finder.useQuery(p.psr.isNew ? null : {
    queryName: ProjectStatusReportEntity,
    filterOptions: [
      { token: ProjectStatusReportEntity.token(a => a.project), value: p.psr.project },
      { token: ProjectStatusReportEntity.token(a => a.customer), value: p.psr.customer },
      { token: ProjectStatusReportEntity.token(a => a.reportDate), operation: 'LessThan', value: p.psr.reportDate }
    ],
    orderOptions: [{ token: ProjectStatusReportEntity.token(a => a.reportDate), orderType: "Descending" }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (previousPSR == null || previousPSR.rows.length == 0)
    return null;

  var lite = previousPSR.rows[0].entity!;

  return <a href={Navigator.navigateRoute(lite)} target="_blank"><strong>{ProjectStatusReportMessage.Previous.niceToString()}</strong> </a>
}

async function getResponsibles(project: Lite<ProjectEntity>): Promise<Lite<IProjectMember>[]> {
  var projectMembers: IProjectMember[] = await Finder.fetchEntities({
    queryName: ProjectMemberEntity,
    filterOptions: [
      { token: ProjectMemberEntity.token(e => e.project), value: project },
    ],
  });
  var externalProjectMembers: IProjectMember[] = await Finder.fetchEntities({
    queryName: ExternalProjectMemberEntity,
    filterOptions: [
      { token: ExternalProjectMemberEntity.token(e => e.project), value: project },
    ],
  });

  var result: Lite<IProjectMember>[] = [];
  if (projectMembers && projectMembers.length > 0)
    result.push(...projectMembers.map(m => toLite(m, false, m.abbreviation || undefined)));

  if (externalProjectMembers && externalProjectMembers.length > 0)
    result.push(...externalProjectMembers.map(m => toLite(m, false, m.abbreviation || undefined)));
  return result.orderBy(m => getToString(m));
}


export namespace Options {
  export let RiskLink: (ctx: TypeContext<ProjectStatusReportEntity>) => React.ReactElement;
  export let MilestoneLink: (ctx: TypeContext<ProjectStatusReportEntity>) => React.ReactElement;
  export let NextActivitiesLink: (ctx: TypeContext<ProjectStatusReportEntity>) => React.ReactElement;
  export let PendingDecsisionLink: (ctx: TypeContext<ProjectStatusReportEntity>) => React.ReactElement;
}
