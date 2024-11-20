import * as React from 'react'
import { AutoLine, EntityLine, TypeContext, EntityDetail, EnumLine } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { toAbsoluteUrl } from '@framework/AppContext';
import { SearchValueLine } from '@framework/Search';
import { ISODocumentEmbedded, ISOReportEntity, ISOReportMessage } from '../Meros.ISO';
import { ProjectEntity, ProjectProgressType } from '../../Meros.Project/Meros.Project';


export default function IsoReport(p: { ctx: TypeContext<ISOReportEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  const [fileLocation, setFileLocation] = React.useState(ctx.value.fileLocationLink);

  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(p => p.reportDate)} />
          <EntityLine ctx={ctx.subCtx(p => p.createdBy)} readOnly />
          <EntityLine ctx={ctx.subCtx(p => p.project)} readOnly />
          <EntityLine ctx={ctx.subCtx(p => p.orderProject)} readOnly />

          <AutoLine ctx={ctx.subCtx(p => p.navisionNumber)} />
          <SearchValueLine ctx={ctx.subCtx(p => p.project)} valueToken={ProjectEntity.token(p => p.state)} />
          <div>
            <div className="form-group form-group-sm">
              <label className="col-form-label col-form-label-sm">{ISOReportEntity.nicePropertyName(a => a.fileLocationLink)}</label>
              <input type="text" className="form-control form-control-sm" defaultValue={fileLocation} onBlur={val => {
                val.preventDefault();
                var regex = new RegExp(/^[a-zA-Z]+:\/\//);
                var value = val.target.value
                if (!regex.test(value)) {
                  value = 'http://' + value;
                }
                if (fileLocation != value) {
                  ctx.value.fileLocationLink = value;
                  ctx.value.modified = true;
                  setFileLocation(value);
                }
              }} />
            </div>
          </div>
          {!ctx.value.isNew && fileLocation &&
            <a href={toAbsoluteUrl(fileLocation)}>{ISOReportMessage.OpenFileLocation.niceToString()}</a>}
          <AutoLine ctx={ctx.subCtx(p => p.comment)} />
        </div>
        <div className="col-sm-9">
          <table className="table table-bordered" >
            <thead>
              <tr className="table-primary" >
                <th scope="col" className="col-5">{ISOReportMessage.ISOMandatoryFolders.niceToString()}</th>
                <th scope="col" className="col-2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.lastStatus)}</th>
                <th scope="col" className="col-2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.status)}</th>
                <th scope="col" className="col-3">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.comment)}</th>
              </tr>
            </thead>
            <tbody>
              <IsoFolderGroup ctx={ctx.subCtx(p => p.offeringGroupFolder)} msg={ISOReportMessage.OfferingAndContracting.niceToString()} rawspan={4 } />
              <tr> <td>{ISOReportMessage.OfferingAndContractManagement.niceToString()} </td> </tr>
              <tr> <td>{ISOReportMessage.Contracts.niceToString()} </td> </tr>
              <tr> <td>{ISOReportMessage.ChangeContracts.niceToString()} </td> </tr>

              <IsoFolderGroup ctx={ctx.subCtx(p => p.reportingGroupFolder)} msg={ISOReportMessage.Reporting.niceToString()} rawspan={4} />
              <tr> <td>{ISOReportMessage.PerformanceRecords.niceToString()} </td> </tr>
              <tr> <td>{ISOReportMessage.Protocols.niceToString()} </td> </tr>
              <tr> <td>{ISOReportMessage.StatusReports.niceToString()} </td> </tr>

              <IsoFolderGroup ctx={ctx.subCtx(p => p.configurationGroupFolder)} msg={ISOReportMessage.ConfigurationAndChangeManagement.niceToString()} rawspan={2} />
              <tr> <td>{ISOReportMessage.PreparationChangeProcedures.niceToString()} </td> </tr>

              <IsoFolderGroup ctx={ctx.subCtx(p => p.logisticGroupFolder)} msg={ISOReportMessage.LogisticsElements.niceToString()} rawspan={3} />
              <tr> <td>{ISOReportMessage.Concepts.niceToString()} </td> </tr>
              <tr> <td>{ISOReportMessage.Documentation.niceToString()} </td> </tr>

              <IsoFolderGroup ctx={ctx.subCtx(p => p.planningGroupFolder)} msg={ISOReportMessage.PlanningAndControl.niceToString()} rawspan={3} />
              <tr> <td>{ISOReportMessage.Organization.niceToString()} </td> </tr>
              <tr> <td>{ISOReportMessage.RiskManagement.niceToString()} </td> </tr>
            </tbody>
          </table>
          <table className="table table-bordered">
            <thead>
              <tr className="table-primary">
                <th scope="col" className="col-5">{ISOReportMessage.ISODocuments.niceToString()}</th>
                <th scope="col" className="col-2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.lastStatus)}</th>
                <th scope="col" className="col-2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.status)}</th>
                <th scope="col" className="col-3">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.comment)}</th>
              </tr>
            </thead>
            <tbody>
              <IsoDocument ctx={ctx.subCtx(p => p.offerOrCalculation)} />
              <IsoDocument ctx={ctx.subCtx(p => p.order)} />
              <IsoDocument ctx={ctx.subCtx(p => p.sample2ChangeProcedure)} />
              <IsoDocument ctx={ctx.subCtx(p => p.proofOfPerformance)} />
              <IsoDocument ctx={ctx.subCtx(p => p.kickOffOrInitialSprintPlanning)} />
              <IsoDocument ctx={ctx.subCtx(p => p.backlogReference)} />
              <IsoDocument ctx={ctx.subCtx(p => p.listOfContactPersons)} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


function IsoDocument(p: { ctx: TypeContext<ISODocumentEmbedded>}) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "None" });
  return (
    <tr style={{ verticalAlign: "middle" }}>
      <td scope="row">{ctx.niceName()}</td>
      <td> <div className="rounded-circle"
        style={{
          width: "20px",
          height: "20px",
          marginLeft: "auto",
          marginRight: "auto",
          backgroundColor: getStatusColor(ctx.value.lastStatus)
        }}
      /> </td>
      <td>       
        {ctx.readOnly ? <ColorCircle status={ctx.value.status} /> : <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} /> }
      </td>
      <td> <AutoLine ctx={ctx.subCtx(p => p.comment)} /> </td>
    </tr>
  );
}

function IsoFolderGroup(p: { ctx: TypeContext<ISODocumentEmbedded>, msg: string, rawspan: number}) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "None" });
  return (
    <tr style={{ borderColor: "#dee2e6", borderTopWidth: "2px", verticalAlign:"middle" }}>
      <td> {p.msg} </td>
      <td rowSpan={p.rawspan} className="text-center">
        <div className="rounded-circle" style={{
          width: "20px",
          height: "20px",
          marginLeft: "auto",
          marginRight: "auto",
          backgroundColor: getStatusColor(ctx.value.lastStatus)
        }} />
      </td>
      <td rowSpan={p.rawspan}>
        {ctx.readOnly ? <ColorCircle status={ctx.value.status} /> : <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} />}
      </td>
      <td rowSpan={p.rawspan}> <AutoLine ctx={ctx.subCtx(p => p.comment)} /> </td>
    </tr>
  );
}

function getStatusColor(status: ProjectProgressType | undefined | null): string {
  return status == "Ok" ? "#6BB700" :
    status == "Warning" ? "#FFAA44" :
      status == "Danger" ? "#E4032E" : "white"
}

export function ColorCircle(p: { status: ProjectProgressType | undefined }): React.JSX.Element {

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

export function IsoDocumentCell(p: { cell: ISODocumentEmbedded }): React.JSX.Element {
  return (
    <OverlayTrigger
      placement={"bottom-end"}
      overlay={
        <Tooltip >
          < div >
            {p.cell.comment || ISOReportMessage.NoComment.niceToString()}
          </div>
        </Tooltip>
      }>
      <div style={{ display: "inline-block", color: getStatusColor(p.cell.status) }}><FontAwesomeIcon icon={p.cell.comment ? "circle-info" : "circle"} /></div>
    </OverlayTrigger>
  );
}

export function NextIsoReport(p: { isr: ISOReportEntity }): React.JSX.Element | null {

  const nextISR = Finder.useQuery(p.isr.isNew ? null : {
    queryName: ISOReportEntity,
    filterOptions: [
      { token: ISOReportEntity.token(a => a.project), value: p.isr.project },
      { token: ISOReportEntity.token(a => a.reportDate), operation: 'GreaterThan', value: p.isr.reportDate }
    ],
    orderOptions: [{ token: ISOReportEntity.token(a => a.reportDate), orderType: "Ascending" }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (nextISR == null || nextISR.rows.length == 0)
    return null;

  var lite = nextISR.rows[0].entity!;
  return <a href={Navigator.navigateRoute(lite)} target="_blank"><strong>{ISOReportMessage.Next.niceToString()}</strong> </a>
}

export function PreviousIsoReport(p: { isr: ISOReportEntity }): React.JSX.Element | null {

  const previousISR = Finder.useQuery(p.isr.isNew ? null : {
    queryName: ISOReportEntity,
    filterOptions: [
      { token: ISOReportEntity.token(a => a.project), value: p.isr.project },
      { token: ISOReportEntity.token(a => a.reportDate), operation: 'LessThan', value: p.isr.reportDate }
    ],
    orderOptions: [{ token: ISOReportEntity.token(a => a.reportDate), orderType: "Descending" }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (previousISR == null || previousISR.rows.length == 0)
    return null;

  var lite = previousISR.rows[0].entity!;

  return <a href={Navigator.navigateRoute(lite)} target="_blank"><strong>{ISOReportMessage.Previous.niceToString()}</strong> </a>
}
