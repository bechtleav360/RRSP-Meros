import * as React from 'react'
import { useParams } from 'react-router'
import { EntityLink, SearchControl, SearchValue, SearchValueLine } from '@framework/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { newLite, toNumberFormat, TypeInfo, Type } from '@framework/Reflection';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Navigator } from '@framework/Navigator';
import { ExpeditureEntity, FinancialsMessage, ForecastEntity, ProjectFinancialMixin, RevenueEntity } from '../Meros.Financials';
import { EntityLine, StyleContext } from '../../../Framework/Signum/React/Lines';
import { LinkButton } from '@framework/Basics/LinkButton';
import { Finder } from '@framework/Finder';
import { Entity, SearchMessage } from '@framework/Signum.Entities';

export default function FinancialsPage(): React.JSX.Element {
  const params = useParams() as { projectId: string };
  var project = React.useMemo(() => newLite(ProjectEntity, params.projectId), [params.projectId]);

  var projData = Finder.useInDBMany(project, {
    budgetReserve: ProjectEntity.token(p => p.entity).mixin(ProjectFinancialMixin).append(a => a.budgetReserve),
    emergencyReserve: ProjectEntity.token(p => p.entity).mixin(ProjectFinancialMixin).append(a => a.emergencyReserve),
  });

  Navigator.useFillToString(project);
  var sc = new StyleContext(undefined, { labelColumns: 4, valueColumns: 4 });

  var formatter = toNumberFormat("C0");
  var formatterPercentage = toNumberFormat("P0");

  function formatEuro(value: number | undefined | null) {
    return value == null ? " - " : formatter.format(value) + " " + "€";
  }

  function formatPercentage(value: number | undefined | null) {
    return value == null ? " - " : "(" + formatterPercentage.format(value) + ")";
  }

  function createNewMessage(type: Type<Entity>) {
    var ti = type.typeInfo();
    return SearchMessage.CreateNew0_G.niceToString().forGenderAndNumber(ti.gender).formatWith(ti.niceName)
  }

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

              <SearchValue ctx={sc} valueToken={RevenueEntity.token(a => a.amount).sum()}
                findOptions={{
                  queryName: RevenueEntity,
                  filterOptions: [{ token: RevenueEntity.token(a => a.project), value: project }],
                }}
                onRender={(val, controller) =>
                  <div className="d-flex flex-column">
                    <p className="card-text">
                      <ul className="list-group">
                        <li className="list-group-item d-flex">Σ {FinancialsMessage.ApprovedRevenues.niceToString()} {val != null && <LinkButton title={FinancialsMessage.ApprovedRevenues.niceToString()} className="ms-auto" onClick={controller.handleClick}>{formatEuro(val)}</LinkButton>}</li>
                        <li className="list-group-item d-flex">{ProjectEntity.mixinNicePropertyName(ProjectFinancialMixin, a => a.budgetReserve)} {projData && formatPercentage(projData.budgetReserve)} <span className="ms-auto">{projData && val != null && formatEuro(-projData.budgetReserve * val)}</span></li>
                        <li className="list-group-item d-flex">{ProjectEntity.mixinNicePropertyName(ProjectFinancialMixin, a => a.emergencyReserve)} {projData && formatPercentage(projData.emergencyReserve)} <span className="ms-auto">{projData && val != null && formatEuro(-projData.emergencyReserve * val)}</span></li>
                        <li className="list-group-item d-flex"><strong>{FinancialsMessage.TotalBudget.niceToString()}</strong> <strong className="ms-auto">{projData && val != null && formatEuro(val * (1 - projData.budgetReserve - projData.emergencyReserve))}</strong></li>
                      </ul>
                    </p>
                    <button role="button" className="btn btn-primary btn-sm ms-auto" onClick={controller.handleClick}>{createNewMessage(RevenueEntity)}</button>
                  </div>
                } />
            </div>
          </div>

        </div>

        <div className="col-sm-6">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h4 className="card-title">{ExpeditureEntity.nicePluralName()}</h4>

              <SearchValue ctx={sc} valueToken={ExpeditureEntity.token(a => a.amount).sum()}
                findOptions={{
                  queryName: ExpeditureEntity,
                  filterOptions: [{ token: ExpeditureEntity.token(a => a.project), value: project }],
                }}
                onRender={(val, controller) =>
                  <div className="d-flex flex-column">
                    <p className="card-text">
                      <ul className="list-group">
                        <li className="list-group-item d-flex">Σ {ExpeditureEntity.nicePluralName()} {val != null && <LinkButton title={ExpeditureEntity.nicePluralName()} className="ms-auto" onClick={controller.handleClick}>{formatEuro(val)}</LinkButton>}</li>
                       
                      </ul>
                    </p>
                    <button role="button" className="btn btn-primary btn-sm ms-auto" onClick={controller.handleClick}>{createNewMessage(ExpeditureEntity)}</button>
                  </div>
                  } />
              </div>
            </div>
            <div className="card border-0 shadow-sm mt-4">
            <div className="card-body">
              <h4 className="card-title">{ForecastEntity.nicePluralName()}</h4>

              <SearchValue ctx={sc} valueToken={ForecastEntity.token(a => a.amount).sum()}
                findOptions={{
                  queryName: ForecastEntity,
                  filterOptions: [{ token: ForecastEntity.token(a => a.project), value: project }],
                }}
                onRender={(val, controller) =>
                      <div className="d-flex flex-column">
                    <p className="card-text">
                      <ul className="list-group">
                        <li className="list-group-item d-flex">Σ {ForecastEntity.nicePluralName()} {val != null && <LinkButton title={ForecastEntity.nicePluralName()} className="ms-auto" onClick={controller.handleClick}>{formatEuro(val)}</LinkButton>}</li>

                      </ul>
                    </p>
                    <button role="button" className="btn btn-primary btn-sm ms-auto" onClick={controller.handleClick}>{createNewMessage(ForecastEntity)}</button>
                  </div>
                } />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
