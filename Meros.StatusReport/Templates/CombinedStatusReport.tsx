import * as React from 'react'
import { DateTime } from 'luxon'
import { Tabs, Tab } from 'react-bootstrap';
import { TypeContext } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { EntityLink } from '@framework/Search';
import { useAPI } from '@framework/Hooks';
import { getToString } from '@framework/Signum.Entities';
import { toLuxonFormat } from '@framework/Reflection';
import { ProjectStatusReportMessage, StatusReportEntity } from '../../Meros.StatusReport/Meros.StatusReport';
import ProjectStatusReport from '../../Meros.StatusReport/Templates/StatusReport';
import { StatusReportClient } from '../StatusReportClient';
import { ProgramEntity } from '../../Meros.Project/Meros.Project';

export default function CombinnedProjectStatusReport(p: { ctx: TypeContext<StatusReportEntity> }): React.JSX.Element {

  const psr = p.ctx.value;

  const lastDate: string | undefined = useAPI(() => Finder.getQueryValue(StatusReportEntity, [
    { token: StatusReportEntity.token(a => a.reportDate), operation: "LessThan", value: p.ctx.value.reportDate },
    { token: StatusReportEntity.token(a => a.domain), value: p.ctx.value.domain },
  ], StatusReportEntity.token(a => a.reportDate).max().toString(), undefined),
    [p.ctx.value.reportDate]);

  var children = useAPI(() => StatusReportClient.API.childProjectStatus(psr.domain.id!.toString(), psr.reportDate),
    [psr.domain, psr.reportDate]);

  const format = toLuxonFormat(undefined, "DateOnly")

  var errors = children?.map(c => {
    const str =
      c.projectStatusReport == null ? ProjectStatusReportMessage.NoReportFound.niceToString() :
        lastDate && c.maxReportDate &&
        (
          c.maxReportDate < lastDate ? <span>{ProjectStatusReportMessage.SourceNotUpdated.niceToString()} {ProjectStatusReportMessage.LastReportDate0.niceToString().formatHtml(<EntityLink lite={c.maxReport!}>{DateTime.fromISO(c.maxReportDate).toFormat(format)}</EntityLink>)}</span> :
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
        <Tab eventKey="program" title={ProgramEntity.niceName()}>
          <ProjectStatusReport ctx={p.ctx} children={children?.map(a => a.projectStatusReport).notNull()} />
        </Tab>
        {children?.filter(a => a.projectStatusReport != null).map(a => <Tab eventKey={a.project.id!.toString()!} title={<span>{getToString(a.project).etc(50)}</span>}>
          <ProjectStatusReport ctx={TypeContext.root(a.projectStatusReport!, { readOnly: true })} parentCtx={p.ctx} />
        </Tab>)}
      </Tabs>
    </div>

  );
}
