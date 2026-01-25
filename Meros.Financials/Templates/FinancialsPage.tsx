import * as React from 'react'
import { useParams } from 'react-router'
import { Dropdown, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { EntityLink, FindOptions, SearchControl, SearchValue, SearchValueLine } from '@framework/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { newLite, toNumberFormat, TypeInfo, Type, toFormatWithFixes } from '@framework/Reflection';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Navigator } from '@framework/Navigator';
import { ExpenditureEntity, FinancialsMessage, ForecastEntity, ProjectFinancialMixin, RevenueEntity } from '../Meros.Financials';
import { EntityLine, StyleContext } from '../../../Framework/Signum/React/Lines';
import { LinkButton } from '@framework/Basics/LinkButton';
import { Finder } from '@framework/Finder';
import { Entity, SearchMessage } from '@framework/Signum.Entities';
import { useAPI, useVersion } from '@framework/Hooks';
import { classes } from '@framework/Globals';
import { QueryToken, SubTokensOptions } from '@framework/FindOptions';

export default function FinancialsPage(): React.JSX.Element {
  const params = useParams() as { projectId: string };
  var project = React.useMemo(() => newLite(ProjectEntity, params.projectId), [params.projectId]);

  var projData = Finder.useInDBMany(project, {
    budgetReserve: ProjectEntity.token(p => p.entity).mixin(ProjectFinancialMixin).append(a => a.budgetReserve),
    emergencyReserve: ProjectEntity.token(p => p.entity).mixin(ProjectFinancialMixin).append(a => a.emergencyReserve),
  });

  Navigator.useFillToString(project);
  var sc = new StyleContext(undefined, { labelColumns: 4, valueColumns: 4 });

  var formatter = toNumberFormat("C2");
  var formatterPercentage = toNumberFormat("P0");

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

  const revenueFO: FindOptions = {
    queryName: RevenueEntity,
    filterOptions: [{ token: RevenueEntity.token(a => a.project), value: project }],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: RevenueEntity.token(a => a.id) },
      { token: RevenueEntity.token(a => a.year) },
      { token: RevenueEntity.token(a => a.chapter) },
      { token: RevenueEntity.token(a => a.title) },
      {
        token: RevenueEntity.token(a => a.amount),
        summaryToken: RevenueEntity.token(a => a.amount).sum(),
      },
      { token: RevenueEntity.token(a => a.isTransferable) },
      { token: RevenueEntity.token(a => a.eUCoFounding) },
    ]
  };

  const [revenueVersion, reloadRevenue] = useVersion();
  const revenue = Finder.useResultTableTyped({
    queryName: RevenueEntity,
    filterOptions: revenueFO.filterOptions!,
    groupResults: true,
  }, {
    amount: RevenueEntity.token(a => a.amount).sum(),
    approvedAmount: RevenueEntity.token(a => a.entity).expression<number>("ApprovedAmount").sum(),
    budgetReserve: RevenueEntity.token(a => a.entity).expression<number>("BudgetReserve").sum(),
    emergencyReserve: RevenueEntity.token(a => a.entity).expression<number>("EmergencyReserve").sum(),
    totalBudget: RevenueEntity.token(a => a.entity).expression<number>("TotalBudget").sum(),
  }, [revenueVersion])?.single();


  const forecastFO: FindOptions = {
    queryName: ForecastEntity,
    filterOptions: [{ token: ForecastEntity.token(a => a.project), value: project }],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: ForecastEntity.token(a => a.id) },
      { token: ForecastEntity.token(a => a.year) },
      { token: ForecastEntity.token(a => a.quarter) },
      {
        token: ForecastEntity.token(a => a.amount),
        summaryToken: ForecastEntity.token(a => a.amount).sum(),
      },
      {
        token: ForecastEntity.token(a => a.entity).expression<number>("CurrentRemainingAmount"),
        summaryToken: ForecastEntity.token(a => a.entity).expression<number>("CurrentRemainingAmount").sum(),
      },
    ]
  };

  const [forecastVersion, reloadForecast] = useVersion();
  const forecast = Finder.useResultTableTyped({
    queryName: ForecastEntity,
    filterOptions: forecastFO.filterOptions!,
    groupResults: true,
  }, {
    amount: ForecastEntity.token(a => a.amount).sum(),
    currentAmount: ForecastEntity.token(a => a.entity).expression<number>("CurrentRemainingAmount").sum(),
  }, [forecastVersion])?.single();


  const suggestedGroupBys = useAPI(() => Finder.parseTokens(ExpenditureEntity, [
    ExpenditureEntity.token(a => a.date).expression<string>("MonthStart"),
    ExpenditureEntity.token(a => a.state),
    ExpenditureEntity.token(a => a.partner),
    ExpenditureEntity.token(a => a.type),
  ], 0 as SubTokensOptions), []);

  const [groupBy, setGroupBy] = React.useState<QueryToken | null>(null); 


  const expeditureFO: FindOptions = {
    queryName: ExpenditureEntity,
    filterOptions: [{ token: ExpenditureEntity.token(a => a.project), value: project }],
    groupResults: groupBy != null,
    columnOptionsMode: groupBy ? "ReplaceAll" : undefined,
    columnOptions: groupBy ? [
      { token: ExpenditureEntity.token(a => a.amount).sum() },
      { token: groupBy.fullKey },
    ] : undefined
  }

  const [expeditureVersion, reloadExpediture] = useVersion();
  const expediture = Finder.useQueryValue(ExpenditureEntity, expeditureFO.filterOptions!, ExpenditureEntity.token(a => a.amount).sum(), undefined, [expeditureVersion]);

  const deviation = revenue == null || forecast == null || expediture == null ? null : revenue.totalBudget - forecast.currentAmount - expediture;

  return (
    <div>
      <div>
        <h3><EntityLink lite={project} /> <FontAwesomeIcon aria-hidden={true} className='mx-2' icon='chevron-right' /> {FinancialsMessage.Financials.niceToString()} </h3>
      </div>

      <div className="row mt-4">

        <div className="col-sm-6">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h4 className="card-title">{RevenueEntity.nicePluralName()}</h4>

              <div className="d-flex flex-column">
                <p className="card-text">
                  <ul className="list-group">
                    <li className="list-group-item"><LinkButton className="d-flex" title={undefined} onClick={async () => { await Finder.explore(revenueFO); reloadRevenue(); }}>
                      <span>{FinancialsMessage.ApprovedRevenues.niceToString()}</span><InfoIcon information={FinancialsMessage.RevenuesForTheCurrentAndPreviousYears.niceToString()} /> <span className="ms-auto">{formatEuro(revenue?.approvedAmount)}</span>
                    </LinkButton>
                    </li>
                    <li className="list-group-item d-flex">{ProjectEntity.mixinNicePropertyName(ProjectFinancialMixin, a => a.budgetReserve)} {formatPercentage(projData?.budgetReserve)} <span className="ms-auto">{formatEuro(revenue && -revenue.budgetReserve)}</span></li>
                    <li className="list-group-item d-flex">{ProjectEntity.mixinNicePropertyName(ProjectFinancialMixin, a => a.emergencyReserve)} {formatPercentage(projData?.emergencyReserve)} <span className="ms-auto">{formatEuro(revenue && -revenue.emergencyReserve)}</span></li>
                    <li className="list-group-item d-flex"><strong>{FinancialsMessage.TotalBudget.niceToString()}</strong> <strong className="ms-auto text-success">{formatEuro(revenue && revenue.totalBudget)}</strong></li>
                  </ul>
                </p>
                <button role="button" className="btn btn-primary btn-sm ms-auto" onClick={async () => {
                  await Navigator.view(RevenueEntity.New({ project }));
                  reloadRevenue();
                }}><FontAwesomeIcon icon="plus" /> {createNewMessage(RevenueEntity)}</button>
              </div>
            </div>
          </div>

        </div>

        <div className="col-sm-6">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h4 className="card-title">{ForecastEntity.nicePluralName()}</h4>

              <div className="d-flex flex-column">
                <p className="card-text">


                  <ul className="list-group">
                    <li className="list-group-item">
                      <LinkButton title={undefined} className="d-flex" onClick={async () => { await Finder.explore(forecastFO); reloadForecast() }}>
                        <span>{ForecastEntity.nicePluralName()}</span> <span className="ms-auto">{formatEuro(forecast?.amount)}</span>
                      </LinkButton>
                    </li>
                    <li className="list-group-item">
                      <strong className="d-flex">
                        <span>{FinancialsMessage.CurrentRemainingAmount.niceToString()}</span><InfoIcon information={FinancialsMessage.ProportionOfTheForecasteExpedituresThatCanStillBeConsumedToday.niceToString()} /> <span className="ms-auto text-danger">{formatEuro(forecast?.currentAmount)}</span>
                      </strong>
                    </li>
                  </ul>
                </p>
                <button role="button" className="btn btn-primary btn-sm ms-auto" onClick={async () => {
                  await Navigator.view(ForecastEntity.New({ project }));
                  reloadForecast();
                }}><FontAwesomeIcon icon="plus"/> {createNewMessage(ForecastEntity)}</button>
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm mt-4">
            <div className="card-body">
              <h4 className="card-title d-flex">{FinancialsMessage.BudgetDeviation.niceToString()}
                <InfoIcon information={<div style={{ whiteSpace: "nowrap", textAlign: "end" }}>
                  {FinancialsMessage.BudgetDeviation.niceToString()} = <br /> {FinancialsMessage.TotalBudget.niceToString()} <br />- {FinancialsMessage.CurrentRemainingAmount.niceToString()}<br /> - {ExpenditureEntity.nicePluralName()}</div>} />
                <strong className={classes("ms-auto me-3", deviation == null ? null : deviation < 0 ? "text-danger" : "text-success")}>{formatEuro(deviation)}</strong>
              </h4>
            </div>
          </div>
        </div>


      </div>

      <div className="mt-4">

        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <div className="d-flex">
              <h4 className="card-title">{ExpenditureEntity.nicePluralName()}</h4>
              <strong className="ms-auto me-3 text-danger">{formatEuro(expediture)}</strong>
            </div>

            <div className="my-3">
              <SearchControl findOptions={expeditureFO} createButtonClass="btn-primary" avoidTableFooterContainer avoidGroupByMessage
                
                onSearch={dataChanged => dataChanged && reloadExpediture()}
                extraButtons={sc => [suggestedGroupBys && {
                  button: <Dropdown >
                    <Dropdown.Toggle variant="outline-info" id="dropdown-basic">
                      {FinancialsMessage.GroupBy.niceToString()}: {groupBy == null ? " - " : groupBy.niceName}
                    </Dropdown.Toggle>
                    <Dropdown.Menu>
                      <Dropdown.Item onClick={() => setGroupBy(null)}> - </Dropdown.Item>
                      {suggestedGroupBys.map(qt => <Dropdown.Item active={groupBy == qt} onClick={() => setGroupBy(qt)}>{qt.niceName}</Dropdown.Item>)}
                    </Dropdown.Menu>
                  </Dropdown>,
                  order: -1,
                }]} />
            </div>
         
          </div>
        </div>
      </div>

    </div>
  );
}

export function InfoIcon(p: { information?: React.ReactNode }): React.ReactElement {
  return (
      <OverlayTrigger
        overlay={
          <Tooltip>
            {p.information}
          </Tooltip>
        }>
      <div className="d-flex align-items-center">
        <FontAwesomeIcon aria-hidden={true} icon="circle-info" className="ms-2" style={{ height: "15px" }} color="gray" tabIndex={0} />
          <span className="sr-only">{FinancialsMessage.Info.niceToString()}</span>
        </div>
      </OverlayTrigger>
  );
}
