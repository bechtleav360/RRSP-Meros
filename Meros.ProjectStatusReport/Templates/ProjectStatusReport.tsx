import * as React from 'react'
import { ValueLine, EntityLine, TypeContext, EntityTable, EntityCombo } from '@framework/Lines'
import {
  ProjectStatusReportEntity, ProjectStatusReportMessage, ProjectProgressStatusEmbedded, ProjectProgressType,
  RiskOrIssueEmbedded, CompletedActivityEmbedded, NextActivityEmbedded, PendingDecisionEmbedded,
  MilestoneEmbedded, ProjectOverallProgressEmbedded, ConsumedTimeStatisticsEmbedded, ConsumedCostStatisticsEmbedded, ProtocolPointEntity, ProjectRiskEntity, MilestoneEntity
} from '../Agile360.ProMT';
import * as Finder from '@framework/Finder';
import * as Navigator from '@framework/Navigator'
import { FileLine } from '@extensions/Signum.Files/Files';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import ProgressBar from '@framework/Components/ProgressBar';
import StackedProgressBar from './StackedProgressBar';
import { CustomerEntity, OrderPositionEntity, OrderPositionState, OrderPositionType } from '../../Billing/Agile360.Billing';
import { IProjectMember, ProjectEntity } from '../../Working/Agile360.Working';
import { SearchValueLine } from '@framework/Search';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { toNumberFormat } from '@framework/Reflection';
import { ExternalProjectMemberEntity, ProjectMemberEntity } from '../../Working/Agile360.Working';
import { getToString, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { stripHtml } from '../ProMTClient';

export default function ProjectStatusReport(p: { ctx: TypeContext<ProjectStatusReportEntity> }) {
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
          <ValueLine ctx={ctx.subCtx(p => p.reportDate)} />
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
                { token: OrderPositionEntity.token(a => a.entity.projects).any(), value: ctx.value.project },
                { token: OrderPositionEntity.token(a => a.order.entity?.customer), value: ctx.value.customer },
                { token: OrderPositionEntity.token(a => a.state), value: OrderPositionState.value("Active") },
                !ctx.value.includeNonBillableOrderPositions ? { token: OrderPositionEntity.token(a => a.entity.type), value: OrderPositionType.value('Billable') } : undefined,
              ],
            }}
          />
          <ValueLine ctx={ctx.subCtx(p => p.addOrderPositionsToReport)} inlineCheckbox={'block'} />
          <ValueLine ctx={ctx.subCtx(p => p.includeNonBillableOrderPositions)} inlineCheckbox={'block'} onChange={forceUpdate} />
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
              <a className="ms-2" href="#" title={ProjectStatusReportMessage.ImportFromProjectRisks.niceToString()}
                onClick={async e => {
                e.preventDefault();
                var riskLites = await Finder.findMany({
                  queryName: ProjectRiskEntity,
                  filterOptions: [
                    { token: ProjectRiskEntity.token(pr => pr.project), value: ctx.value.project, frozen: true },
                    { token: ProjectRiskEntity.token(pr => pr.type), value: 'Risk', frozen: true },
                  ]
                });
                if (riskLites == null)
                  return;

                var risks = await Finder.getResultTable({
                  queryName: ProjectRiskEntity,
                  filterOptions: [{ token: ProjectRiskEntity.token(pr => pr.entity), operation: 'IsIn', value: riskLites }],
                  columnOptionsMode: "ReplaceAll",
                  columnOptions: [
                    { token: ProjectRiskEntity.token(pr => pr.entity.riskDescription) },
                    { token: ProjectRiskEntity.token(pr => pr.entity).expression("MeasureDescription") },
                  ],
                });

                if (risks == null)
                  return;

                risks.rows.map(r => ctx.value.topRisksAndIssues.push(newMListElement(RiskOrIssueEmbedded.New({
                  type: 'Risk',
                  riskOrIssue: (r.columns[0] as string)?.etc(150),
                  mitigationMeasure: r.columns[1] ? (r.columns[1] as string)?.etc(150) : null!,
                }))));

                forceUpdate();
              }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
            </span>}
            columns={EntityTable.typedColumns<RiskOrIssueEmbedded>([
              {
                property: p => p.type,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.type)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "15%" } },
              },
              {
                property: p => p.riskOrIssue,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.riskOrIssue)} valueLineType={'TextArea'} />,
                headerHtmlAttributes: { style: { width: "45%" } },
              },
              {
                property: p => p.mitigationMeasure,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.mitigationMeasure)} valueLineType={'TextArea'} />,
                headerHtmlAttributes: { style: { width: "40%" } },
              },
            ])}
          />
        </div>
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.recentMilestones)}
            label={<span>
              {ProjectStatusReportEntity.nicePropertyName(sr => sr.recentMilestones)}
              <a className="ms-2" href="#" title={ProjectStatusReportMessage.ImportFromMilestones.niceToString()}
                onClick={async e => {
                  e.preventDefault();
                  var lites = await Finder.findMany({
                    queryName: MilestoneEntity,
                    filterOptions: [{ token: MilestoneEntity.token(m => m.project), value: ctx.value.project, frozen: true }]
                  });
                  if (lites == null)
                    return;

                  var milestones = await Finder.getResultTable({
                    queryName: MilestoneEntity,
                    filterOptions: [{ token: MilestoneEntity.token(m => m.entity), operation: 'IsIn', value: lites}],
                    columnOptionsMode: "ReplaceAll",
                    columnOptions: [
                      { token: MilestoneEntity.token(m => m.entity.name) },
                      { token: MilestoneEntity.token(m => m.entity.targetDate) },
                    ],
                  });

                  if (milestones == null)
                    return;

                  milestones.rows.map(r => ctx.value.recentMilestones.push(newMListElement(MilestoneEmbedded.New({
                    milestone: r.columns[0],
                    targetDate: r.columns[1],
                  }))));

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
            </span>}

            columns={EntityTable.typedColumns<MilestoneEmbedded>([
              {
                property: p => p.milestone,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.milestone)} valueLineType={'TextArea'} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "60%" } },
              },
              {
                property: p => p.targetDate,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.targetDate)} />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
              {
                property: p => p.actualDate,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.actualDate)} />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
            ])}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.lastImportantActivities)}
            columns={EntityTable.typedColumns<CompletedActivityEmbedded>([
              {
                property: p => p.activity,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.activity)} valueLineType={'TextArea'} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.completedOn,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.completedOn)} />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ])}
          />
        </div>
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(p => p.nextImportantActivities)}
            label={<span>
              {ProjectStatusReportEntity.nicePropertyName(sr => sr.nextImportantActivities)}
              <a className="ms-2" href="#" title={ProjectStatusReportMessage.ImportFromProtocolPoints.niceToString()}
                onClick={async e => {
                  e.preventDefault();
                  var lites = await Finder.findMany({
                    queryName: ProtocolPointEntity,
                    filterOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.project), value: ctx.value.project, frozen: true },
                      { token: ProtocolPointEntity.token(pp => pp.state), value: "Open"}
                      ]
                  });
                  if (lites == null)
                    return;

                  var protocolPoints = await Finder.getResultTable({
                    queryName: ProtocolPointEntity,
                    filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.entity), operation: 'IsIn', value: lites }],
                    columnOptionsMode: "ReplaceAll",
                    columnOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.entity.description) },
                      { token: ProtocolPointEntity.token(pp => pp.entity.deadline) },
                    ],
                  });

                  if (protocolPoints == null)
                    return;

                  protocolPoints.rows.map(r => ctx.value.nextImportantActivities.push(newMListElement(NextActivityEmbedded.New({
                    activity: stripHtml(r.columns[0]),
                    targetDate: r.columns[1],
                  }))));

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
            </span>}
            columns={EntityTable.typedColumns<NextActivityEmbedded>([
              {
                property: p => p.activity,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.activity)} valueLineType={'TextArea'} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.targetDate,
                template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.targetDate)} />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ])}
          />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(p => p.pendingDecisions)}
        label={<span>
          {ProjectStatusReportEntity.nicePropertyName(sr => sr.pendingDecisions)}
          <a className="ms-2" href="#" title={ProjectStatusReportMessage.ImportFromProtocolPoints.niceToString()}
            onClick={async e => {
              e.preventDefault();
              var lites = await Finder.findMany({
                queryName: ProtocolPointEntity,
                filterOptions: [
                  { token: ProtocolPointEntity.token(pp => pp.project), value: ctx.value.project, frozen: true },
                  { token: ProtocolPointEntity.token(pp => pp.state), value: "Open" }
                ]
              });
              if (lites == null)
                return;

              var protocolPoints = await Finder.getResultTable({
                queryName: ProtocolPointEntity,
                filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.entity), operation: 'IsIn', value: lites }],
                columnOptionsMode: "ReplaceAll",
                columnOptions: [
                  { token: ProtocolPointEntity.token(pp => pp.entity.description) },
                  { token: ProtocolPointEntity.token(pp => pp.entity.responsible) },
                  { token: ProtocolPointEntity.token(pp => pp.entity.deadline) },
                ],
              });

              if (protocolPoints == null)
                return;

              protocolPoints.rows.map(r => ctx.value.pendingDecisions.push(newMListElement(PendingDecisionEmbedded.New({
                description: stripHtml(r.columns[0]),
                responsible: r.columns[1],
                date: r.columns[2],
              }))));

              forceUpdate();
            }}
            style={{ color: "gray" }}>
            <FontAwesomeIcon icon="magnifying-glass" />
          </a>
        </span>}
        columns={EntityTable.typedColumns<PendingDecisionEmbedded>([
          {
            property: p => p.description,
            template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.description)} valueLineType={'TextArea'} initiallyFocused />,
            headerHtmlAttributes: { style: { width: "30%" } },
          },
          {
            property: p => p.responsible,
            template: (ectx, row) => <EntityCombo ctx={ectx.subCtx(p => p.responsible)} data={responsibles} toStringFromData />,
            headerHtmlAttributes: { style: { width: "20%" } },
          },
          {
            property: p => p.date,
            template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.date)} />,
            headerHtmlAttributes: { style: { width: "20%" } },
          },
          {
            property: p => p.comment,
            template: (ectx, row) => <ValueLine ctx={ectx.subCtx(p => p.comment)} valueLineType={'TextArea'} />,
            headerHtmlAttributes: { style: { width: "30%" } },
          },
        ])}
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
          <ValueLine ctx={ctx.subCtx(p => p.billedTime)} readOnly />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctx.subCtx(p => p.consumedTime)} readOnly />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctx.subCtx(p => p.maxTime)} readOnly />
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
          <ValueLine ctx={ctx.subCtx(p => p.billedCost)} readOnly />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctx.subCtx(p => p.consumedCost)} readOnly />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctx.subCtx(p => p.maxCost)} readOnly />
        </div>
      </div>
      <StackedProgressBar  maxValue={ctx.value.maxCost} values={[{ forgroundValue: ctx.value.billedCost, backgroundValue: ctx.value.consumedCost, color: "success" }]} />
    </>
  );
}

function OveralProgress(p: { ctx: TypeContext<ProjectOverallProgressEmbedded> }) {
  var ctx = p.ctx;
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(p => p.progress)} />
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
            <ValueLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} />
          }
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(p => p.comment)} />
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
      <td> <ValueLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} /> </td>
      <td> <ValueLine ctx={ctx.subCtx(p => p.comment)} /> </td>
    </tr>
  );
}

function getStatusColor(status: ProjectProgressType | undefined): string {
  return status == "Ok" ? "#6BB700" :
    status == "Warning" ? "#FFAA44" :
      status == "Danger" ? "#E4032E" : "white"
}

export function ColorCircle(p: { status: ProjectProgressType | undefined }) {

  return (<div className="rounded-circle"
    style={{
      width: "20px",
      height: "20px",
      marginLeft: "auto",
      marginRight: "auto",
      backgroundColor: getStatusColor(p.status)
    }}
  />);

}

export function KeyIndicatorCell(p: { cell: ProjectProgressStatusEmbedded }) {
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

export function OverallProgressCell(p: { cell: ProjectOverallProgressEmbedded }) {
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

export function ConsumedTimeCell(p: { cell: ConsumedTimeStatisticsEmbedded }) {
  var numFormat = toNumberFormat("0");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          <div >
            <table className="table table-sm bg-light m-0">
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
            </table>
          </div>
        </Tooltip>
      }>
      <div>
        <StackedProgressBar maxValue={p.cell.maxTime} values={[{ forgroundValue: p.cell.billedTime, backgroundValue: p.cell.consumedTime, color: "primary" }]} />
      </div>
    </OverlayTrigger>
  );
}

export function ConsumedCostCell(p: { cell: ConsumedCostStatisticsEmbedded }) {

  var numFormat = toNumberFormat("0.00");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          <div >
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

export function NextProjectStatusReport(p: { psr: ProjectStatusReportEntity }) {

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

export function PreviousProjectStatusReport(p: { psr: ProjectStatusReportEntity }) {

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
