import * as React from 'react'
import { useParams } from 'react-router'
import { toNumberFormat, Type } from '@framework/Reflection';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ExpenditureEntity, FinancialMessage, RevenueEntity, RevenueStatus } from '../Meros.Financials';
import { Entity, JavascriptMessage, Lite, SearchMessage, getToString, is, liteKey, parseLite, toLite } from '@framework/Signum.Entities';
import { Accordion } from 'react-bootstrap'
import { useAPI, useAPIWithReload } from '../../../Framework/Signum/React/Hooks';
import { FinancialInfo, FinancialsClient } from '../FinancialsClient';
import { FontAwesomeIcon } from '../../../Framework/Signum/React/Lines';
import ProgressBar from '../../../Framework/Signum/React/Components/ProgressBar';
import { DateTime } from 'luxon'
import './FinanceManagement.css'
import { Navigator } from '../../../Framework/Signum/React/Navigator';
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { classes } from '../../../Framework/Signum/React/Globals';

export default function FinanceManagement(): React.JSX.Element | string {
  const params = useParams() as { domainKey: string };
  var domain = React.useMemo(() => parseLite(params.domainKey) as Lite<IDomainEntity>, [params.domainKey]);
  Navigator.useFillToString(domain);
  const [financialInfos, reloadFinancialInfos] = useAPIWithReload(() => FinancialsClient.API.getFinancialInfos(params.domainKey),
    [params.domainKey], { avoidReset: true });

  if (financialInfos === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <h3>{FinancialMessage.FinanceManagement.niceToString()}</h3>

      {!ProjectEntity.isLite(domain) && <div className='alert alert-success'><FinanceSummary
        domain={domain}
        sumRev={financialInfos.flatMap(f => f.revenues).sum(r => r.amount)}
        revCount={financialInfos.flatMap(f => f.revenues).length}
        sumExp={financialInfos.flatMap(f => f.expenditures).sum(r => r.amount)}
        expCount={financialInfos.flatMap(f => f.expenditures).length}
      /></div>}
      <Accordion className='mt-5'>
        {financialInfos.map(f => <ProjectFinancialInfo key={f.lite.id} fi={f} editable={ProjectEntity.isLite(domain) && is(domain, f.lite)} onRefresh={reloadFinancialInfos} />)}
      </Accordion>
    </div>
  );
}

const formatter = toNumberFormat("C2");
const formatterPercentage = toNumberFormat("P0");

function formatEuro(value: number | undefined | null) {
  return value === undefined ? "…" : value == null ? " - " : formatter.format(value) + " " + "€";
}

function formatPercentage(value: number | undefined) {
  return value == undefined ? "…" : formatterPercentage.format(value);
}

function createNewMessage(type: Type<Entity>) {
  var ti = type.typeInfo();
  return SearchMessage.CreateNew0_G.niceToString().forGenderAndNumber(ti.gender).formatWith(ti.niceName)
}

function ProjectFinancialInfo(p: { fi: FinancialInfo, editable: boolean, onRefresh: () => void }) {
  var project = p.fi.lite;

  return (<Accordion.Item key={liteKey(project)} className={"mb-3"} eventKey={liteKey(project)} >
    <Accordion.Header>
      <FinanceSummary
        domain={project}
        parent={p.editable ? undefined : p.fi.parent}
        sumRev={p.fi.revenues.sum(r => r.amount)}
        revCount={p.fi.revenues.length}
        sumExp={p.fi.expenditures.sum(r => r.amount)}
        expCount={p.fi.expenditures.length}
      />
    </Accordion.Header>
    <Accordion.Body>
      <div className='mb-2'>
        <FontAwesomeIcon icon='chart-bar' className='me-2' />
        {FinancialMessage.OverviewByBudgetTitle.niceToString()}
        {p.editable && <span className='btn btn-sm btn-outline-secondary ms-5' role='button' onClick={e => {
          e.preventDefault();
          Navigator.view(RevenueEntity.New({ project: project as Lite<ProjectEntity> })).then(r => p.onRefresh());
        }}>{createNewMessage(RevenueEntity)}</span>}
      </div>
      <Accordion>
        {p.fi.revenues.map(r => <ProjectRevenue key={r.id} revenue={r} expenditures={p.fi.expenditures.filter(e => is(e.revenue, r))} editable={p.editable} onRefresh={p.onRefresh} />)}
      </Accordion>
    </Accordion.Body>
  </Accordion.Item>)
}

function FinanceSummary({ domain, parent, sumRev, revCount, sumExp, expCount }: {
  domain: Lite<IDomainEntity>,
  parent?: Lite<IDomainEntity>,
  sumRev: number,
  revCount: number,
  sumExp: number,
  expCount: number,
}) {
  const available = sumRev - sumExp;
  const utilization = sumRev > 0 ? sumExp / sumRev : 0;

  return (
    <div style={{ flexGrow: 1 }}>
      <div className=''>
        <strong>{getToString(domain)}</strong>
        {parent && <span>({FinancialMessage.IsPartOf0.niceToString(getToString(parent))})</span>}
      </div>
      <div className="row mx-1 mt-2">
        <div className="col-sm-3">
          <div className="finance-card">
            <div><FontAwesomeIcon icon="arrow-down" color='var(--bs-success)' fontSize='1.5rem' /></div>
            <div style={{ fontWeight: 'bolder', color: 'var(--bs-success)' }}>{formatEuro(sumRev)}</div>
            <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.TotalRevenue.niceToString()}</div>
            <div style={{ fontSize: '0.75rem' }} >{FinancialMessage._0Title.niceToString(revCount)}</div>
          </div>
        </div>
        <div className="col-sm-3">
          <div className="finance-card">
            <div><FontAwesomeIcon icon="arrow-up" color='var(--bs-danger)' fontSize='1.5rem' /></div>
            <div style={{ fontWeight: 'bolder', color: 'var(--bs-danger)' }}>{formatEuro(sumExp)}</div>
            <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.TotalExpenditure.niceToString()}</div>
            <div style={{ fontSize: '0.75rem' }} >{FinancialMessage._0Bookings.niceToString(expCount)}</div>
          </div>
        </div>
        <div className="col-sm-3">
          <div className="finance-card">
            <div><FontAwesomeIcon icon="check-circle" color={available > 0 ? 'var(--bs-success)' : 'var(--bs-danger)'} fontSize='1.5rem' /></div>
            <div style={{ fontWeight: 'bolder', color: available > 0 ? 'var(--bs-success)' : 'var(--bs-danger)' }}>{formatEuro(available)}</div>
            <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.TotalAvailable.niceToString()}</div>
          </div>
        </div>
        <div className="col-sm-3">
          <div className="finance-card">
            <div><FontAwesomeIcon icon="bars-progress" color={utilization <= 1 ? 'var(--bs-success)' : 'var(--bs-danger)'} fontSize='1.5rem' /></div>
            <div style={{ fontWeight: 'bolder', color: available <= 1 ? 'var(--bs-success)' : 'var(--bs-danger)' }}>{formatPercentage(utilization)}</div>
            <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.Utilization.niceToString()}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
function ProjectRevenue(p: { revenue: RevenueEntity, expenditures: ExpenditureEntity[], editable: boolean, onRefresh: () => void }) {
  var rev = p.revenue;
  var sumExp = p.expenditures.sum(e => e.amount);
  var utilization = rev.amount ? sumExp / rev.amount : 0;
  return (<Accordion.Item key={liteKey(toLite(rev))} className={"mb-3"} eventKey={liteKey(toLite(rev))} >
    <Accordion.Header>
      <div className='w-100 me-2'>
        <div className="row mb-2" style={{ fontSize: 16 }}>
          <div className="col-sm-3">
            <div className=''>{getToString(rev.cameralisticAllocation)} {p.editable && <LinkButton className='ms-2' href='#' title={RevenueEntity.niceName()} onClick={e => {
              e.preventDefault();
              e.stopPropagation();
              Navigator.view(p.revenue).then(p.onRefresh);
            }}><FontAwesomeIcon icon='edit' /></LinkButton>}</div>
            <div className=''>{rev.financialYear}</div>
          </div>
          <div className="col-sm-3">
            <div className=''>{rev.title}</div>
            <div className=''>{getToString(rev.type)}</div>
          </div>
          <div className="col-sm-3">
            <div className={classes(rev.status == 'Inactive' ? 'text-danger' : undefined)}>{RevenueStatus.niceToString(rev.status)}</div>
          </div>
          <div className="col-sm-3">
            {p.editable && <span className='btn btn-sm btn-outline-secondary' role='button' style={{ fontSize: 14 }}
              onClick={e => {
                e.preventDefault();
                Navigator.view(ExpenditureEntity.New({ revenue: toLite(rev) })).then(r => p.onRefresh());
              }}>{createNewMessage(ExpenditureEntity)}</span>}
          </div>
        </div>
        <ProgressBar value={utilization} message={formatEuro(rev.amount)}
          color={utilization > 1 ? 'danger' : 'success'} />
        <div className='d-flex justify-content-between mt-2' style={{ fontSize: 16 }}>
          <div><FontAwesomeIcon icon='arrow-down' className='me-1' color='var(--bs-success)' />{RevenueEntity.niceName()}: {formatEuro(rev.amount)}</div>
          <div>{FinancialMessage.Utilization.niceToString()}: {formatPercentage(utilization)}</div>
          <div><FontAwesomeIcon icon='arrow-up' className='me-1' color='var(--bs-danger)' />{ExpenditureEntity.niceName()}: {formatEuro(sumExp)}</div>
        </div>
      </div>
    </Accordion.Header>
    <Accordion.Body>
      <div>{ExpenditureEntity.nicePluralName()} ({p.expenditures.length})</div>
      {p.expenditures.map(exp => <div key={exp.id} className='mb-2 p-3 d-flex justify-content-between'
        onClick={p.editable ? e => {
          e.preventDefault();
          Navigator.view(exp).then(() => p.onRefresh());
        } : undefined}
        style={{
          cursor: p.editable ? 'pointer' : undefined,
          backgroundColor: 'var(--bs-tertiary-bg)',
          borderLeft: '4px solid var(--bs-danger)',
        }}>
        <div>
          <div><strong><small>{exp.title}</small></strong></div>
          <FontAwesomeIcon icon='calendar-alt' className='me-1' />
          <small>{DateTime.fromISO(exp.date).toLocaleString()}</small>
        </div>
        <div className='text-danger'><strong>-{formatEuro(exp.amount)}</strong></div>
      </div>)}

    </Accordion.Body>
  </Accordion.Item>)

}
