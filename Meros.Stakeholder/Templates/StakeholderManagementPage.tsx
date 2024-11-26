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
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { StakeholderClient } from '../StakeholderClient';
import { StakeholderMap, CellContext } from './StakeholderMap';

export default function StakeholderManagementPage(): React.JSX.Element {
  const params = useParams();

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefreshCount] = React.useState(0);

  var model = React.useMemo(() => {
    var m = StakeholderModel.New();
    if (params.projectId)
      m.project = newLite(ProjectEntity, params.projectId);
    return m;
  }, [params.projectId]);

  var wordTemplate = useAPI(() => StakeholderClient.API.getContactListTemplate(model.project.id!.toString()), [model.project]);

  var stakeholders = useAPI(() => Finder.fetchEntities({
    queryName: StakeholderEntity, filterOptions: [{ token: StakeholderEntity.token(e => e.entity.project), value: model.project }]
  }), [model.project, refreshCount]);
  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div>
        <h2 className="my-2 " style={{ color: 'darkblue' }}><FontAwesomeIcon icon="users" color="lightblue" /> &nbsp;{StakeholderMessage.StakeholderManagement.niceToString()}</h2>
      </div>
      <div className="row">
        <div className="col-sm-3">
          <AutoFocus> <EntityLine ctx={ctx.subCtx(m => m.project)} onChange={forceUpdate} /> </AutoFocus>
        </div>
        <div className="col-sm-3">
        </div>
      </div>
      <br />
      {ctx.value.project &&
        <div>
          <SearchControl
            hideFullScreenButton
            findOptions={{
              queryName: StakeholderEntity,
              filterOptions: [{ token: StakeholderEntity.token(a => a.project), value: ctx.value.project, frozen: true },]
            }}
            onSearch={() => setRefreshCount(refreshCount + 1)}
            extraButtons={sc => [
              {
                order: 10, button: <button className="btn btn-outline-success" disabled={wordTemplate == null} style={{ opacity: wordTemplate == null ? 0.3 : undefined }}
                  onClick={() => {
                  WordClient.API.createAndDownloadReport({ template: wordTemplate!, lite: model.project }).then(response => {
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
        { token: StakeholderEntity.token(a => a.project), value: model.project },
        { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), value: cc.influence },
        { token: StakeholderEntity.token(a => a.degreeOfAffectedness), value: cc.affectedness },
        { token: StakeholderEntity.token(a => a.typeOfAffectedness), value: isNegative ? "Negative" : "Positive" },
      ]
    }}
      initialValue={stakeholders?.filter(s => s.degreeOfAffectedness == cc.affectedness && s.degreeOfInfluenceOrPower == cc.influence && s.typeOfAffectedness == (isNegative ? "Negative" : "Positive")).length ?? 0}
      isLink
      onExplored={() => setRefreshCount(a => a + 1)}
      onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={StakeholderEntity.nicePluralName()}
        style={{
          textAlign: "center",
          width: "25px",
          height: "25px",
          marginLeft: auto,
          marginRight: auto,
          border: "1px solid gray",
          backgroundColor: 'mintcream',
        }}><small>{val} </small></div> : undefined} />;
  }
}


