import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import * as AppContext from "@framework/AppContext";
import { Finder } from '@framework/Finder';
import { useAPI } from '@framework/Hooks';
import { TypeContext } from '@framework/Lines';
import { SearchValue } from '@framework/Search';
import { JavascriptMessage, Lite, liteKey, parseLite } from '@framework/Signum.Entities';
import { auto } from '@popperjs/core';
import * as React from 'react';
import { IDomainEntity, ProjectEntity } from '../../../Meros/Meros.Project/Meros.Project';
import { RiskMessage, RiskCategoryTableEntity, RiskEntity } from '../../../Meros/Meros.Risk/Meros.Risk';
import { RiskCategoryTableViewer } from '../../../Meros/Meros.Risk/Templates/RiskCategoryTable';
import { CustomPartProps } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';
import { useParams, useSearchParams } from 'react-router-dom';
import { RiskClient } from '../../../Meros/Meros.Risk/RiskClient';

export default function RiskPart(p: CustomPartProps<IDomainEntity>): React.JSX.Element {
  const domain = p.entity;

  const [refreshCount, setRefreshCount] = React.useState(0);

  var risks = useAPI(() => Finder.fetchEntities({
    queryName: RiskEntity,
    filterOptions: [
      { token: RiskEntity.token(e => e.entity.domain), value: domain },
      { token: RiskEntity.token(e => e.entity.status), value: "Active" }
    ]
  }), [domain, refreshCount]);

  var riskCategoryTable = useAPI(() => RiskClient.API.getRiskCategoryTable(liteKey(domain!), "Risk"), [domain]);

  if (riskCategoryTable === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

 
  return (
    <div style={{ overflowX: 'hidden' }}>
      {riskCategoryTable && <div>
        <RiskCategoryTableViewer entity={riskCategoryTable}
          cellContent={cc =>
            <SearchValue findOptions={{
              queryName: RiskEntity,
              includeDefaultFilters: false,
              filterOptions: [
                { token: RiskEntity.token(a => a.domain), value: domain },
                { token: RiskEntity.token(a => a.type), value: "Risk" },
                { token: RiskEntity.token(a => a.status), value: "Active" },
                { token: RiskEntity.token(a => a.probability), operation: 'GreaterThanOrEqual', value: cc.probability.minValue },
                { token: RiskEntity.token(a => a.probability), operation: 'LessThanOrEqual', value: cc.probability.maxValue },
                { token: RiskEntity.token(a => a.impact), operation: 'GreaterThanOrEqual', value: cc.impact.minValue },
                { token: RiskEntity.token(a => a.impact), operation: 'LessThanOrEqual', value: cc.impact.maxValue },
              ]
            }}
              initialValue={risks?.filter(r => r.type == 'Risk' && r.probability != null && r.probability >= cc.probability.minValue && r.probability <= cc.probability.maxValue &&
                r.impact != null && r.impact >= cc.impact.minValue && r.impact <= cc.impact.maxValue).length ?? 0}
              isLink
              onExplored={() => setRefreshCount(a => a + 1)}
              onRender={(val, controller) => val > 0 ? (
                  <button
                    type="button"
                    className="rounded-circle"
                    onClick={controller.handleClick}
                    title={RiskEntity.nicePluralName()}
                    style={{
                      textAlign: "center",
                      width: "25px",
                      height: "25px",
                      marginLeft: "auto",
                      marginRight: "auto",
                      border: "1px solid gray",
                      backgroundColor: "mintcream",
                    }}>
                    <small>{val}</small>
                  </button>
                ) : undefined
              }
            />
          }
        />
      </div>}
    </div >
  );
}

