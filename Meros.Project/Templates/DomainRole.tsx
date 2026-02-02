import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine } from '@framework/Lines';
import { AccessLevel, DomainRoleEntity, DomainRoleMessage, DomainRoleTypeEmbedded } from '../Meros.Project';
import { useAPI, useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { ProjectClient } from '../ProjectClient';
import { TypeAllowedBasic } from '../../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules';
import { JavascriptMessage, SearchMessage, is, newMListElement, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { AccessibleRow, AccessibleTable } from '../../../Framework/Signum/React/Basics/AccessibleTable';
import { TypeEntity } from '../../../Framework/Signum/React/Signum.Basics';
import { ColorRadio } from '@extensions/Signum.Authorization/Rules/ColoredRadios';
import { getTypeInfo } from '@framework/Reflection';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { Dic } from '@framework/Globals';
import { SearchControl } from '../../../Framework/Signum/React/Search';

export default function DomainRole(p: { ctx: TypeContext<DomainRoleEntity> }): React.JSX.Element | string {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();
  const types = useAPI(() => ctx.value.isNew ? Promise.resolve(null) : ProjectClient.API.getTypesAndAccess(ctx.value.minimumUserRole, ctx.value.level), [ctx.value.isNew, ctx.value.minimumUserRole, ctx.value.level]);
  const moduleNames = useAPI(() => ProjectClient.API.moduleNames(), []);
  const [filter, setFilter] = React.useState<string>("");

  if (types === undefined || moduleNames == null)
    return JavascriptMessage.loading.niceToString();

  function getModuleName(namespace: string) {
    return moduleNames![namespace] ?? namespace;
  }

  const typesMap = ctx.value.isNew ? undefined : Object.values(types!).groupToMap(t => t.typeEntity.namespace, t => t.typeEntity);

  function showNamespaceChecked(namespace: string | null, access: AccessLevel | "None") {
    if (!namespace)
      return false;

    var allTypes = Array.from(typesMap!.get(namespace)!);
    var savedTypes = ctx.value.types.filter(t => allTypes.some(nt => is(t.element.entityType, nt)));
    if (access == "None" && savedTypes.length == 0)
      return true;
    if (savedTypes.filter(t => t.element.accessLevel == access).length == allTypes.length)
      return true;
    return false;
  }

  function showRadio(type: TypeEntity | null, nameSpace: string | null, access: AccessLevel | "None") {
    if (access == 'None')
      return true;

    if (type) {
      return types?.[type.className].accessLevels.includes(access);
    } else if (nameSpace) {
      return Array.from(typesMap!.get(nameSpace)!).some(t => types?.[t.className].accessLevels.includes(access))
    }
    return false;
  }

  function renderRadio(type: TypeEntity | null, nameSpace: string | null, access: AccessLevel | "None", color: string) {
    const niceName = access === "None" ? TypeAllowedBasic.niceToString(access) : AccessLevel.niceToString(access)!;
    var item = type ? ctx.value.types.singleOrNull(t => is(t.element.entityType, type as TypeEntity)) : undefined;

    if (!showRadio(type, nameSpace, access))
      return null;

    return (
    <ColorRadio
      checked={nameSpace ? showNamespaceChecked(nameSpace, access) : (!item && access == 'None' ? true : item?.element.accessLevel == access)}
      title={niceName}
      color={color}
      readOnly={ctx.readOnly}
      onClicked={async e => {
        if (nameSpace) {
          var result = await MessageModal.show({
            title: DomainRoleMessage.ConfirmChangeAccessLevel.niceToString(),
            message: DomainRoleMessage.AreYouSureYouWantToSetAccessLevelOfAllContainingEntitiesTo0.niceToString(niceName),
            buttons: 'yes_no'
          });
          if (result == 'no')
            return;

          var allTypes = Array.from(typesMap!.get(nameSpace)!);
          var savedTypes = ctx.value.types.filter(t => allTypes.some(nt => is(t.element.entityType, nt)));

          if (access == 'None')
            savedTypes.forEach(st => ctx.value.types.remove(st));
          else {
            Array.from(typesMap!.get(nameSpace)!).forEach(t => {
              let i = ctx.value.types.singleOrNull(st => is(st.element.entityType, t));
              let maxAccess = types?.[t.className].accessLevels.includes(access) ? access : types?.[t.className].accessLevels.last()!;
              if (i) {
                i.element.accessLevel = maxAccess;
                i.element.modified = true;
              } else {
                ctx.value.types.push(newMListElement(DomainRoleTypeEmbedded.New({ entityType: toLite(t), accessLevel: maxAccess })));
              }
            });
          }          
          ctx.value.modified = true;
          forceUpdate();
          return;
        }

        if (access == "None") {
          if (item)
            ctx.value.types.remove(item);
        }
        else {
          if (item == null)
            ctx.value.types.push(newMListElement(DomainRoleTypeEmbedded.New({ entityType: toLite(type as TypeEntity), accessLevel: access })));
          else {
            item.element.accessLevel = access;
            item.element.modified = true;
          }
        }

        ctx.value.modified = true;
        forceUpdate();
      }}
    />
  );
  }

  function isMatch(t: TypeEntity) {
    if (!filter)
      return true;

    if (getModuleName(t.namespace).toLowerCase().contains(filter))
      return true;

    var ti = getTypeInfo(t.cleanName);
    if (ti.name.toLowerCase().contains(filter) || ti.niceName?.toLowerCase().contains(filter))
      return true;

    return false;
  }

  var hasAdmin = types && Dic.getValues(types).some(t => t.accessLevels.includes("Admin"));

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} />
          <EntityLine ctx={ctx.subCtx(b => b.minimumUserRole)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.level)} onChange={forceUpdate} />
          <EntityLine ctx={ctx.subCtx(b => b.onlyFor)} create={false} />
        </div>
      </div>
      {types && <div className='container'>
        <AccessibleTable
          aria-label={DomainRoleMessage.ModulesAccessLevel.niceToString()}
          className="table table-sm mt-5">
          <thead className='sticky-top'>
            <tr >
              <th>
                <div >
                  <input type="text" className="form-control form-control-sm" id="filter" placeholder={`${SearchMessage.Search.niceToString()}...`}
                    value={filter} onChange={e => setFilter(e.currentTarget.value.toLowerCase())} />
                </div>
              </th>
              {hasAdmin && <th style={{ textAlign: "center" }}>
                {AccessLevel.niceToString("Admin")}
              </th>}
              <th style={{ textAlign: "center" }}>
                {AccessLevel.niceToString("Write")}
              </th>
              <th style={{ textAlign: "center" }}>
                {AccessLevel.niceToString("Read")}
              </th>
              <th style={{ textAlign: "center" }}>
                {TypeAllowedBasic.niceToString("None")}
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.values(types).map(t => t.typeEntity).filter(t => isMatch(t)).groupBy(t => t.namespace).orderBy(t => getModuleName(t.key)).map(gr => <>
              <AccessibleRow key={gr.key} className="table-secondary">
                <td ><strong className='ms-1' title={gr.key}>{getModuleName(gr.key)}</strong></td>
                {hasAdmin && <td style={{ textAlign: "center" }} >
                  {renderRadio(null, gr.key, AccessLevel.value('Admin'), "navy")}
                </td>}
                <td style={{ textAlign: "center" }} >
                  {renderRadio(null, gr.key, AccessLevel.value('Write'), "green")}
                </td>
                <td style={{ textAlign: "center" }}>
                  {renderRadio(null, gr.key, AccessLevel.value('Read'), "#FFAD00")}
                </td>
                <td style={{ textAlign: "center" }}>
                  {renderRadio(null, gr.key, TypeAllowedBasic.value("None"), "red")}
                </td>
              </AccessibleRow>
              {gr.elements.orderBy(type => getTypeInfo(type.cleanName).niceName).map((t, i) => {
                var ti = getTypeInfo(t.cleanName);
                return <AccessibleRow key={t.namespace + "." + t.className} >
                  <td style={{ paddingBottom: i == (gr.elements.length - 1) ? 50 : undefined }} >
                    <span className='ms-4' title={t.cleanName}>{ti.niceName}</span>
                  </td>
                  {hasAdmin && <td style={{ textAlign: "center" }} >
                    {renderRadio(t, null, AccessLevel.value('Admin'), "navy")}
                  </td>}
                  <td style={{ textAlign: "center" }} >
                    {renderRadio(t, null, AccessLevel.value('Write'), "green")}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {renderRadio(t, null, AccessLevel.value('Read'), "#FFAD00")}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {renderRadio(t, null, TypeAllowedBasic.value("None"), "red")}
                  </td>
                </AccessibleRow>
              })}
            </>)}
          </tbody>
        </AccessibleTable>
      </div>}
    </div>
  );
}

