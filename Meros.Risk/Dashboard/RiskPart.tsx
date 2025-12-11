import { Finder } from '@framework/Finder';
import { useAPI } from '@framework/Hooks';
import { SearchValue } from '@framework/Search';
import { JavascriptMessage, liteKey } from '@framework/Signum.Entities';
import * as React from 'react';
import { CustomPartProps } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';
import { RiskClient } from '../RiskClient';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { RiskEntity } from '../Meros.Risk';
import { RiskCategoryTableViewer } from '../Templates/RiskCategoryTable';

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
                      width: "25px",
                      height: "25px",
                      marginLeft: "auto",
                      marginRight: "auto",
                      border: "1px solid gray",
                      backgroundColor: "mintcream",
                      padding: "0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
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

