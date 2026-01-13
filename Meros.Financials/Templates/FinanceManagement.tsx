import * as React from 'react'
import { useParams } from 'react-router'
import { toNumberFormat, Type } from '@framework/Reflection';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ExpenditureEntity, FinancialMessage, RevenueEntity } from '../Meros.Financials';
import { Entity, JavascriptMessage, Lite, SearchMessage, getToString, is, parseLite } from '@framework/Signum.Entities';
import { Accordion } from 'react-bootstrap'
import { useAPI } from '../../../Framework/Signum/React/Hooks';
import { FinancialInfo, FinancialsClient } from '../FinancialsClient';
import { FontAwesomeIcon } from '../../../Framework/Signum/React/Lines';
import ProgressBar from '../../../Framework/Signum/React/Components/ProgressBar';
import { DateTime } from 'luxon'
import './FinanceManagement.css'
import { Navigator } from '../../../Framework/Signum/React/Navigator';

export default function FinanceManagement(): React.JSX.Element | string {
  const params = useParams() as { domainKey: string };
  var domain = React.useMemo(() => parseLite(params.domainKey) as Lite<IDomainEntity>, [params.domainKey]);

  const financialInfos = useAPI(() => FinancialsClient.API.getFinancialInfos(params.domainKey), [params.domainKey]);

  if (financialInfos === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <h3>{FinancialMessage.FinanceManagement.niceToString()}</h3>
      <Accordion>
        {financialInfos.map(f => <ProjectFinancialInfo key={f.lite.id} fi={f} editable={ProjectEntity.isLite(domain) && is(domain, f.lite)} />)}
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
  return value == undefined ? "…" : "(" + formatterPercentage.format(value) + ")";
}

function createNewMessage(type: Type<Entity>) {
  var ti = type.typeInfo();
  return SearchMessage.CreateNew0_G.niceToString().forGenderAndNumber(ti.gender).formatWith(ti.niceName)
}

function ProjectFinancialInfo(p: { fi: FinancialInfo, editable: boolean }) {
  var project = p.fi.lite;
  const sumRev = p.fi.revenues.sum(r => r.amount);
  const sumExp = p.fi.expenditures.sum(r => r.amount);
  const available = sumRev - sumExp;
  const utilization = sumRev > 0 ? sumExp / sumRev : 0;
  return <div>
    <Accordion.Item key={project.id} className={"sf-accordion-element mb-3"} eventKey={project.id?.toString()!} >
      <Accordion.Header>
        <div style={{ flexGrow: 1 }}>
          <div className=''>
            <strong>{getToString(project)}</strong>
            {p.fi.parent && <span>({FinancialMessage.IsPartOf0.niceToString(getToString(p.fi.parent))})</span>}
          </div>
          <div className="row mx-4 mt-2">
            <div className="col-sm-3">
              <div className="finance-card">
                <div><FontAwesomeIcon icon="arrow-down" color='var(--bs-success)' fontSize='1.5rem' /></div>
                <div style={{ fontWeight: 'bolder', color: 'var(--bs-success)' }}>{formatEuro(sumRev)}</div>
                <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.TotalRevenue.niceToString()}</div>
                <div style={{ fontSize: '0.75rem' }} >{FinancialMessage._0Title.niceToString(p.fi.revenues.length)}</div>
              </div>
            </div>
            <div className="col-sm-3">
              <div className="finance-card">
                <div><FontAwesomeIcon icon="arrow-up" color='var(--bs-danger)' fontSize='1.5rem' /></div>
                <div style={{ fontWeight: 'bolder', color: 'var(--bs-danger)' }}>{formatEuro(sumExp)}</div>
                <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.TotalExpenditure.niceToString()}</div>
                <div style={{ fontSize: '0.75rem' }} >{FinancialMessage._0Bookings.niceToString(p.fi.expenditures.length)}</div>
              </div>
            </div>
            <div className="col-sm-3">
              <div className="finance-card">
                <div><FontAwesomeIcon icon="check-circle" color={available > 0 ? 'var(--bs-success)' : 'var(--bs-danger)'} fontSize='1.5rem' /></div>
                <div style={{ fontWeight: 'bolder', color: available > 0 ? 'var(--bs-success)' : 'var(--bs-danger)' }}>{formatEuro(p.fi.expenditures.sum(r => r.amount))}</div>
                <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.TotalAvailable.niceToString()}</div>
              </div>
            </div>
            <div className="col-sm-3">
              <div className="finance-card">
                <div><FontAwesomeIcon icon="percent" color={utilization <= 1 ? 'var(--bs-success)' : 'var(--bs-danger)'} fontSize='1.5rem' /></div>
                <div style={{ fontWeight: 'bolder', color: available <= 1 ? 'var(--bs-success)' : 'var(--bs-danger)' }}>{formatPercentage(utilization)}</div>
                <div style={{ fontSize: '0.75rem' }} >{FinancialMessage.Utilization.niceToString()}</div>
              </div>
            </div>
          </div>
        </div>
      </Accordion.Header>
      <Accordion.Body>
        <div className='alert alert-info'>{FinancialMessage.OverviewByBudgetTitle.niceToString()}
          {p.editable && <button className='btn btn-sm btn-secondary mx-4' onClick={e => {
            e.preventDefault();
            Navigator.view(RevenueEntity.New({ project: project as Lite<ProjectEntity> }))
          }}>{createNewMessage(RevenueEntity)}</button>}
          {p.editable && <button className='btn btn-sm btn-secondary '>{createNewMessage(ExpenditureEntity)}</button>}
        </div>
        {p.fi.revenues.map(r => <ProjectRevenue key={r.id} revenue={r} expenditures={p.fi.expenditures.filter(e => is(e.revenue, r))} editable={p.editable} />)}
      </Accordion.Body>
    </Accordion.Item>
  </div>
}

function ProjectRevenue(p: { revenue: RevenueEntity, expenditures: ExpenditureEntity[], editable: boolean }) {
  var rev = p.revenue;
  var sumExp = p.expenditures.sum(e => e.amount);
  var utilization = sumExp / rev.amount;
  return <div>
    <Accordion.Item key={rev.id} className={"sf-accordion-element mb-3"} eventKey={rev.id?.toString()!} >
      <Accordion.Header>
        <div className='d-flex justify-content-between'>
          <div className='alert alert-info'>{getToString(rev.cameralisticAllocation)}</div>
          <div className='alert alert-success'>
            <FontAwesomeIcon icon='check-circle' color='var(--bs-success)' />
            {formatEuro(rev.amount)}
          </div>
        </div>
        <ProgressBar value={utilization} message={formatEuro(rev.amount)} color={utilization > 1 ? 'danger' : 'success'} />
        <div className='d-flex justify-content-between'>
          <div><FontAwesomeIcon icon='arrow-down' color='var(--bs-success)' />{RevenueEntity.niceName()}: {formatEuro(rev.amount)}</div>
          <div>{FinancialMessage.Utilization.niceToString()}: {formatPercentage(utilization)}</div>
          <div><FontAwesomeIcon icon='arrow-up' color='var(--bs-danger)' />{ExpenditureEntity.niceName()}: {formatEuro(sumExp)}</div>
        </div>
      </Accordion.Header>
      <Accordion.Body>
        <div>{ExpenditureEntity.nicePluralName()} ({p.expenditures.length})</div>
        {p.expenditures.map(exp => <div key={exp.id} className='mb-2 p-3'
          style={{ backgroundColor: 'var(--bs-secondary)', borderLeft: '4px solid var(--bs-danger)', borderRadius: 5 }}>
          <div>
            <div><strong>{exp.title}</strong></div>
            <FontAwesomeIcon icon='calendar' />
            {DateTime.fromISO(exp.date).toLocaleString()}
          </div>
          <div className='text-danger'><strong>-{formatEuro(exp.amount)}</strong></div>
        </div>)}

      </Accordion.Body>
    </Accordion.Item>
  </div>
}
