import * as React from 'react';
import { DateTime } from 'luxon';
import { Tabs, Tab } from 'react-bootstrap';
import { FontAwesomeIcon, TypeContext } from '@framework/Lines';
import { Finder } from '@framework/Finder';
import { EntityLink } from '@framework/Search';
import { useAPI } from '@framework/Hooks';
import { getToString, liteKey } from '@framework/Signum.Entities';
import { toLuxonFormat } from '@framework/Reflection';
import { StatusReportMessage, StatusReportEntity } from '../../Meros.StatusReport/Meros.StatusReport';
import StatusReport from '../../Meros.StatusReport/Templates/StatusReport';
import { StatusReportClient } from '../StatusReportClient';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';

export default function CombinnedStatusReport(p: { ctx: TypeContext<StatusReportEntity> }): React.JSX.Element {

  const psr = p.ctx.value;

  const lastDate: string | undefined = useAPI(() => Finder.getQueryValue(StatusReportEntity, [
    { token: StatusReportEntity.token(a => a.reportDate), operation: "LessThan", value: p.ctx.value.reportDate },
    { token: StatusReportEntity.token(a => a.domain), value: p.ctx.value.domain },
  ], StatusReportEntity.token(a => a.reportDate).max().toString(), undefined),
    [p.ctx.value.reportDate]);

  var children = useAPI(() => StatusReportClient.API.childProjectStatus(psr.domain, psr.reportDate),
    [psr.domain, psr.reportDate]);

  const format = toLuxonFormat(undefined, "DateOnly")

  var errors = children?.map(c => {
    const str =
      c.statusReport == null ? <span className="text-danger">{StatusReportMessage.NoReportFound.niceToString()}</span> :
        lastDate && c.maxReportDate &&
        (
          c.maxReportDate < lastDate ? <span className="text-danger">{StatusReportMessage.SourceNotUpdated.niceToString()} {StatusReportMessage.LastReportDate0.niceToString().formatHtml(<EntityLink lite={c.maxReport!}>{DateTime.fromISO(c.maxReportDate).toFormat(format)}</EntityLink>)}</span> :
            p.ctx.value.reportDate < c.maxReportDate && psr.generatedFile == null ? <span className="text-warning">{StatusReportMessage.UpdateInTheFutureAvailable.niceToString()} {StatusReportMessage.LastReportDate0.niceToString().formatHtml(<EntityLink lite={c.maxReport!}>{DateTime.fromISO(c.maxReportDate).toFormat(format)}</EntityLink>)}</span> :
              null
        );

    if (str == null)
      return null;

    return <li key={liteKey(c.domain)}><EntityLink lite={c.domain} />: {str}</li>;
  }).notNull();


  return (
    <div>
      {errors && errors.length > 0 && <div role="alert">
        <ul>
          {errors}
        </ul>
      </div>
      }
      <Tabs id="appTabs">
        <Tab eventKey="parent" title={ProgramEntity.isLite(psr.domain) ? ProgramEntity.niceName() : PortfolioEntity.niceName()}>
          <StatusReport ctx={p.ctx} childReports={children?.map(a => a.statusReport).notNull()} />
        </Tab>
        {children?.filter(a => a.statusReport != null).map(a => {
          return <Tab key={liteKey(a.domain)} eventKey={liteKey(a.domain)} title={<span> {a.isReportingChild && <FontAwesomeIcon icon='sitemap' className='me-1' />} {getToString(a.domain).etc(50)} </span>}>
            <StatusReport ctx={TypeContext.root(a.statusReport!, { readOnly: true })} parentCtx={p.ctx} />
          </Tab>
        })}
      </Tabs>
    </div>

  );
}
