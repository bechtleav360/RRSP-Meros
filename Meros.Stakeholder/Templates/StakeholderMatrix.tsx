import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { SearchValue } from '@framework/Search';
import { auto } from '@popperjs/core';
import { Finder } from '@framework/Finder';
import { StakeholderEntity, StakeholderMessage } from '../Meros.Stakeholder';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { StakeholderMap, CellContext } from './StakeholderMap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import * as AppContext from "@framework/AppContext"
import { liteKey, toLite } from '@framework/Signum.Entities';

export default function StakeholderMatrix(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | null {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  const [refreshCount, setRefreshCount] = React.useState(0);

  var stakeholders = useAPI(() => Finder.fetchEntities({
    queryName: StakeholderEntity, filterOptions: [{ token: StakeholderEntity.token(e => e.entity.domain), value: ctx.value }]
  }), [ctx.value, refreshCount]);
  return (
    <div style={{ overflowX: 'hidden' }}>
      <div>
        <button type="button" className='btn btn-sm btn-outline-secondary'
          onClick={e => {
            e.preventDefault();

            AppContext.navigate(`/stakeholderManagement/${liteKey(toLite(ctx.value))}`)
          }}
        >
          <FontAwesomeIcon aria-hidden={true} icon="users" color="lightblue" className='me-1' />
          {StakeholderEntity.nicePluralName()}
        </button>
      </div>
      <div className="row">
        <div className="col-xl-6 text-center">
          <h3>{StakeholderMessage.PositiveStakeholders.niceToString()}</h3>
          <StakeholderMap isNegative={false} cellContent={cc => renderCell(cc, false)} />
        </div>
        <div className="col-xl-6 text-center">
          <h3>{StakeholderMessage.NegativeStakeholders.niceToString()}</h3>
          <StakeholderMap isNegative={true} cellContent={cc => renderCell(cc, true)} />
        </div>
      </div>
    </div>
  );

  function renderCell(cc: CellContext, isNegative: boolean): React.ReactElement<any, string | React.JSXElementConstructor<any>> {
    return <SearchValue findOptions={{
      queryName: StakeholderEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: StakeholderEntity.token(a => a.domain), value: ctx.value },
        { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), value: cc.influence },
        { token: StakeholderEntity.token(a => a.degreeOfAffectedness), value: cc.affectedness },
        { token: StakeholderEntity.token(a => a.entity.typeOfAffectedness), value: isNegative ? "Negative" : "Positive" },
      ]
    }}
      initialValue={stakeholders?.filter(s => s.degreeOfAffectedness == cc.affectedness && s.degreeOfInfluenceOrPower == cc.influence && s.typeOfAffectedness == (isNegative ? "Negative" : "Positive")).length ?? 0}
      isLink
      onExplored={() => setRefreshCount(a => a + 1)}
      onRender={(val, controller) => val > 0 ? (
          <button
            type="button"
            className="rounded-circle"
            onClick={controller.handleClick}
            title={StakeholderEntity.nicePluralName()}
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
      } />;
  }
}

