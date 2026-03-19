import * as React from 'react'
import { useParams } from 'react-router'
import { EntityLine, TypeContext } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { SearchControl, SearchValue } from '@framework/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { auto } from '@popperjs/core';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { Finder } from '@framework/Finder';
import { newLite } from '@framework/Reflection';
import { WordClient } from '@extensions/Signum.Word/WordClient'
import { saveFile } from '@framework/Services';
import { StakeholderEntity, StakeholderMessage, StakeholderModel } from '../Meros.Stakeholder';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { StakeholderClient } from '../StakeholderClient';
import { StakeholderMap, CellContext } from './StakeholderMap';
import { Lite, parseLite } from '@framework/Signum.Entities';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';

export default function StakeholderManagementPage(): React.JSX.Element {
  const params = useParams() as { domainKey: string };

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefreshCount] = React.useState(0);

  var model = React.useMemo(() => {
    var m = StakeholderModel.New();
    m.domain = parseLite(params.domainKey) as Lite<IDomainEntity>;
    return m;
  }, [params.domainKey]);
  var wordTemplate = useAPI(() => model.domain && StakeholderClient.API.getContactListTemplate(model.domain.id!.toString()), [model.domain]);

  var stakeholders = useAPI(() => Finder.fetchEntities({
    queryName: StakeholderEntity, filterOptions: [{ token: StakeholderEntity.token(e => e.entity.domain), value: model.domain }]
  }), [model.domain, refreshCount]);
  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div>
        <h2 className="my-2"><FontAwesomeIcon aria-hidden={true} icon="users" color="lightblue" /> &nbsp;{StakeholderMessage.StakeholderManagement.niceToString()}</h2>
      </div>
      <div className="row">
        <div className="col-sm-3">
          <AutoFocus> <EntityLine ctx={ctx.subCtx(m => m.domain)} onChange={forceUpdate} /> </AutoFocus>
        </div>
        <div className="col-sm-3">
        </div>
      </div>
      <br />
      {ctx.value.domain &&
        <div>
          <SearchControl
            hideFullScreenButton
            findOptions={{
              queryName: StakeholderEntity,
              filterOptions: [{ token: StakeholderEntity.token(a => a.domain), value: ctx.value.domain, frozen: true },],
              orderOptions: [{ token: StakeholderEntity.token(s => s.name), orderType: 'Ascending' }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions: [
                {token: StakeholderEntity.token(s => s.id) },
                {token: StakeholderEntity.token(s => s.member) },
                {
                  token: StakeholderEntity.token(s => s.role),
                  displayName: () =>
                    ctx.value.domain?.EntityType === ProgramEntity.typeName ? ProgramEntity.niceName() + "-" + StakeholderEntity.nicePropertyName(s => s.role) :
                      ctx.value.domain?.EntityType === ProjectEntity.typeName ? ProjectEntity.niceName() + "-" + StakeholderEntity.nicePropertyName(s => s.role) :
                      ctx.value.domain?.EntityType === PortfolioEntity.typeName ? PortfolioEntity.niceName() + "-" + StakeholderEntity.nicePropertyName(s => s.role) :
                        StakeholderEntity.nicePropertyName(s => s.role)
                },  
                {token: StakeholderEntity.token(s => s.email) },
                {token: StakeholderEntity.token(s => s.phone) },
                {token: StakeholderEntity.token(s => s.degreeOfAffectedness) },
                {token: StakeholderEntity.token(s => s.degreeOfInfluenceOrPower) },
                {token: StakeholderEntity.token(s => s.behavioralStrategy) },
                {token: StakeholderEntity.token(s => s.responsible) },
                ],  
            }}
            onSearch={() => setRefreshCount(refreshCount + 1)}
            extraButtons={sc => [
              {
                order: 10, button: <button type="button" className="btn btn-outline-success" disabled={wordTemplate == null} aria-disabled={wordTemplate == null} style={{ opacity: wordTemplate == null ? 0.3 : undefined }}
                  onClick={() => {
                  WordClient.API.createAndDownloadReport({ template: wordTemplate!, lite: model.domain }).then(response => {
                    if (!response)
                      return;

                    return saveFile(response);
                  })
                }} >{StakeholderMessage.ExportContactList.niceToString()} </button>
              }]}
          />
          <br />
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
      }
    </div>
  );

  function renderCell(cc: CellContext, isNegative: boolean): React.ReactElement<any, string | React.JSXElementConstructor<any>> {
    return <SearchValue findOptions={{
      queryName: StakeholderEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: StakeholderEntity.token(a => a.domain), value: model.domain },
        { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), value: cc.influence },
        { token: StakeholderEntity.token(a => a.degreeOfAffectedness), value: cc.affectedness },
        { token: StakeholderEntity.token(a => a.entity.typeOfAffectedness), value: isNegative ? "Negative" : "Positive" },
      ],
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


