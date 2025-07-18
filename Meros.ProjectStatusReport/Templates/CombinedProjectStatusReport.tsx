import * as React from 'react'
import { DateTime } from 'luxon'
import { Tabs, Tab } from 'react-bootstrap';
import { AutoLine, EntityLine, TypeContext, EntityTable, EntityCombo, EnumLine, CheckboxLine, TextAreaLine, FontAwesomeIcon, TextBoxLine } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator'
import { FileLine } from '@extensions/Signum.Files/Files';
import { EntityLink, SearchValueLine } from '@framework/Search';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { EntityControlMessage, getToString, Lite, toLite } from '@framework/Signum.Entities';
import { ProjectStatusReportEntity, ProjectStatusReportMessage, ConsumedTimeStatisticsEmbedded, ConsumedCostStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded } from '../Meros.ProjectStatusReport';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { ExternalProjectMemberEntity, IProjectMember, ProjectEntity, ProjectMemberEntity, ProjectProgressType, ProjectType } from '../../Meros.Project/Meros.Project';
import { OrderPositionEntity, OrderPositionState, OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar';
import { ColorCircle, getStatusColor, ProjectStatusReportClient } from '../ProjectStatusReportClient';
import ProjectStatusReport from './ProjectStatusReport';
import { ajaxGet } from '@framework/Services';
import { toLuxonFormat } from '@framework/Reflection';

export default function CombinnedProjectStatusReport(p: { ctx: TypeContext<ProjectStatusReportEntity> }): React.JSX.Element {

  const psr = p.ctx.value;

  const lastDate: string | undefined = useAPI(() => Finder.getQueryValue(ProjectStatusReportEntity, [
    { token: ProjectStatusReportEntity.token(a => a.reportDate), operation: "LessThan", value: p.ctx.value.reportDate },
    { token: ProjectStatusReportEntity.token(a => a.project), value: p.ctx.value.project },
  ], ProjectStatusReportEntity.token(a => a.reportDate).max().toString(), undefined),
    [p.ctx.value.reportDate]);

  var children = useAPI(() => ProjectStatusReportClient.API.childProjectStatus(psr.project.id!.toString(), psr.reportDate),
    [psr.project, psr.reportDate]);

  const format = toLuxonFormat(undefined, "DateOnly")

  var errors = children?.map(c => {
    const str =
      c.projectStatusReport == null ? ProjectStatusReportMessage.NoReportFound.niceToString() :
        lastDate && c.maxReportDate &&
        (
          c.maxReportDate < lastDate ? <span>{ProjectStatusReportMessage.ProjectNotUpdated.niceToString()} {ProjectStatusReportMessage.LastReportDate0.niceToString().formatHtml(<EntityLink lite={c.maxReport!}>{DateTime.fromISO(c.maxReportDate).toFormat(format)}</EntityLink>)}</span> :
            p.ctx.value.reportDate < c.maxReportDate ? <span>{ProjectStatusReportMessage.UpdateInTheFutureAvailable.niceToString()} {ProjectStatusReportMessage.LastReportDate0.niceToString().formatHtml(<EntityLink lite={c.maxReport!}>{DateTime.fromISO(c.maxReportDate).toFormat(format)}</EntityLink>)}</span> :
              null
        );

    if (str == null)
      return null;

    return <li><EntityLink lite={c.project} />: {str}</li>;
  }).notNull();


  return (
    <div>
      {errors && errors.length > 0 && <div className="alert alert-danger" role="alert">
        <ul>
          {errors}
        </ul>
      </div>
      }
      <Tabs id="appTabs">
        <Tab eventKey="program" title={ProjectType.niceToString("Program")}>
          <ProjectStatusReport ctx={p.ctx} children={children?.map(a => a.projectStatusReport).notNull()} />
        </Tab>
        {children?.filter(a => a.projectStatusReport != null).map(a => <Tab eventKey={a.project.id!.toString()!} title={<span>{getToString(a.project).etc(50)}</span>}>
          <ProjectStatusReport ctx={TypeContext.root(a.projectStatusReport!, { readOnly: true })} parentCtx={p.ctx} />
        </Tab>)}
      </Tabs>
    </div>

  );
}
