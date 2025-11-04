import * as React from 'react'
import { AutoLine, EntityLine, TypeContext, EntityDetail, EnumLine } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { toAbsoluteUrl } from '@framework/AppContext';
import { SearchValueLine } from '@framework/Search';
import { ISODocumentEmbedded, ISOReportEntity, ISOReportMessage } from '../Meros.ISO';
import { ProjectEntity, ProgressType } from '../../Meros.Project/Meros.Project';
import { OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { AccessibleRow, AccessibleTable } from '../../../Framework/Signum/React/Basics/AccessibleTable';


export default function IsoReport(p: { ctx: TypeContext<ISOReportEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  const [fileLocation, setFileLocation] = React.useState(ctx.value.fileLocationLink);

  return (
    <div>
      <div className="row">
        <div className="colsm3">
          <AutoLine ctx={ctx.subCtx(p => p.reportDate)} />
          <EntityLine ctx={ctx.subCtx(p => p.createdBy)} readOnly />
          <EntityLine ctx={ctx.subCtx(p => p.orderProject)} />
          <SearchValueLine ctx={ctx.subCtx(p => p.orderProject)} valueToken={OrderProjectEntity.token(p => p.state)} />
          <div>
            <div className="formgroup formgroupsm">
              <label className="colformlabel colformlabelsm">{ISOReportEntity.nicePropertyName(a => a.fileLocationLink)}</label>
              <input type="text" className="formcontrol formcontrolsm" defaultValue={fileLocation} onBlur={val => {
                val.preventDefault();
                var regex = new RegExp(/^[azAZ]+:\/\//);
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
        <div className="colsm9">
          <AccessibleTable
            aria-label={ISOReportMessage.ISOMandatoryFolders.niceToString()}
            className="table tablebordered"
            mapCustomComponents={new Map([[IsoFolderGroup, "tr"]])}
            multiselectable={false}>
            <thead>
              <tr>
                <th className="col5">{ISOReportMessage.ISOMandatoryFolders.niceToString()}</th>
                <th className="col2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.lastStatus)}</th>
                <th className="col2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.status)}</th>
                <th className="col3">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.comment)}</th>
              </tr>
            </thead>
            <tbody>
              <IsoFolderGroup
                ctx={ctx.subCtx(p => p.offeringGroupFolder)}
                msg={ISOReportMessage.OfferingAndContracting.niceToString()}
                rawspan={4} />
              <tr>
                <td>{ISOReportMessage.OfferingAndContractManagement.niceToString()}</td>
              </tr>
              <tr>
                <td>{ISOReportMessage.Contracts.niceToString()}</td>
              </tr>
              <tr>
                <td>{ISOReportMessage.ChangeContracts.niceToString()}</td>
              </tr>

              <IsoFolderGroup
                ctx={ctx.subCtx(p => p.reportingGroupFolder)}
                msg={ISOReportMessage.Reporting.niceToString()}
                rawspan={4} />
              <tr>
                <td>{ISOReportMessage.PerformanceRecords.niceToString()}</td>
              </tr>
              <tr>
                <td>{ISOReportMessage.Protocols.niceToString()}</td>
              </tr>
              <tr>
                <td>{ISOReportMessage.StatusReports.niceToString()}</td>
              </tr>

              <IsoFolderGroup
                ctx={ctx.subCtx(p => p.configurationGroupFolder)}
                msg={ISOReportMessage.ConfigurationAndChangeManagement.niceToString()}
                rawspan={2} />
              <tr>
                <td>{ISOReportMessage.PreparationChangeProcedures.niceToString()}</td>
              </tr>

              <IsoFolderGroup
                ctx={ctx.subCtx(p => p.logisticGroupFolder)}
                msg={ISOReportMessage.LogisticsElements.niceToString()}
                rawspan={3} />
              <tr>
                <td>{ISOReportMessage.Concepts.niceToString()}</td>
              </tr>
              <tr>
                <td>{ISOReportMessage.Documentation.niceToString()}</td>
              </tr>

              <IsoFolderGroup
                ctx={ctx.subCtx(p => p.planningGroupFolder)}
                msg={ISOReportMessage.PlanningAndControl.niceToString()}
                rawspan={3} />
              <tr>
                <td>{ISOReportMessage.Organization.niceToString()}</td>
              </tr>
              <tr>
                <td>{ISOReportMessage.RiskManagement.niceToString()}</td>
              </tr>
            </tbody>
          </AccessibleTable>

          <AccessibleTable
            aria-label={ISOReportMessage.ISODocuments.niceToString()}
            className="table tablebordered"
            mapCustomComponents={new Map([[IsoDocument, "tr"]])}
            multiselectable={false}>
            <thead>
              <tr>
                <th className="col5">{ISOReportMessage.ISODocuments.niceToString()}</th>
                <th className="col2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.lastStatus)}</th>
                <th className="col2">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.status)}</th>
                <th className="col3">{ISOReportEntity.nicePropertyName(a => a.offeringGroupFolder.comment)}</th>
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
          </AccessibleTable>
        </div>
      </div>
    </div>
  );
}


function IsoDocument(p: { ctx: TypeContext<ISODocumentEmbedded> }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "None" });
  return (
    <AccessibleRow style={{ verticalAlign: "middle" }}>
      <td>{ctx.niceName()}</td>
      <td> <div className="roundedcircle"
        style={{
          width: "20px",
          height: "20px",
          marginLeft: "auto",
          marginRight: "auto",
          backgroundColor: getStatusColor(ctx.value.lastStatus)
        }}
      /> </td>
      <td>
        {ctx.readOnly ? <ColorCircle status={ctx.value.status} /> : <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProgressType | undefined} />} />}
      </td>
      <td> <AutoLine ctx={ctx.subCtx(p => p.comment)} /> </td>
    </AccessibleRow>
  );
}

function IsoFolderGroup(p: { ctx: TypeContext<ISODocumentEmbedded>, msg: string, rawspan: number }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "None" });
  return (
    <AccessibleRow style={{ borderColor: "#dee2e6", borderTopWidth: "2px", verticalAlign: "middle" }} >
      <td> {p.msg} </td>
      <td rowSpan={p.rawspan} className="textcenter">
        <div className="roundedcircle" style={{
          width: "20px",
          height: "20px",
          marginLeft: "auto",
          marginRight: "auto",
          backgroundColor: getStatusColor(ctx.value.lastStatus)
        }} />
      </td>
      <td rowSpan={p.rawspan}>
        {ctx.readOnly ? <ColorCircle status={ctx.value.status} /> : <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProgressType | undefined} />} />}
      </td>
      <td rowSpan={p.rawspan}> <AutoLine ctx={ctx.subCtx(p => p.comment)} /> </td>
    </AccessibleRow>
  );
}

function getStatusColor(status: ProgressType | undefined | null): string {
  return status == "Ok" ? "#6BB700" :
    status == "Warning" ? "#FFAA44" :
      status == "Danger" ? "#E4032E" : "white"
}

export function ColorCircle(p: { status: ProgressType | undefined }): React.JSX.Element {

  return (<div className="roundedcircle"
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
      <div style={{ display: "inlineblock", color: getStatusColor(p.cell.status) }}>
        <FontAwesomeIcon
          icon={p.cell.comment ? "circle-info" : "circle"}
          title={p.cell.comment ?? ISOReportMessage.NoComment.niceToString()}
          aria-label={p.cell.comment ?? ISOReportMessage.NoComment.niceToString()}/>
      </div>
    </OverlayTrigger>
  );
}

export function NextIsoReport(p: { isr: ISOReportEntity }): React.JSX.Element | null {

  const nextISR = Finder.useQuery(p.isr.isNew ? null : {
    queryName: ISOReportEntity,
    filterOptions: [
      { token: ISOReportEntity.token(a => a.orderProject), value: p.isr.orderProject },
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
      { token: ISOReportEntity.token(a => a.orderProject), value: p.isr.orderProject },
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
