import * as React from "react";
import { Finder } from "@framework/Finder";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import { CareerPathEntity, CareerPathOperation, ChangeGlobalKeyModel, OrganizationalUnitEntity, PositionEntity, PositionMessage, PositionOperation, PracticeEntity, RoleAssignmentEntity, RoleDefinitionEntity, SalaryRangeEntity, UserCareerMixin, UserCareerPermission } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { Cryptography } from "./Career/Cryptography";
import { JavascriptMessage, Lite, OperationMessage, getToString, toLite } from "@framework/Signum.Entities";
import { isPermissionAuthorized } from "@framework/AppContext";
import { PermissionSymbol } from "@framework/Signum.Basics";
import MessageModal from "@framework/Modals/MessageModal";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { useAPI, useAPIWithReload } from "@framework/Hooks";
import { getTypeInfo } from "@framework/Reflection";
import { classes } from "@framework/Globals";
import AutoLineModal from "@framework/AutoLineModal";

export namespace CareerClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(OrganizationalUnitEntity, m => import('./Career/OrganizationalUnit')));
    Navigator.addSettings(new EntitySettings(PositionEntity, m => import('./Career/Position')));
    Navigator.addSettings(new EntitySettings(SalaryRangeEntity, m => import('./Career/SalaryRange'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(PracticeEntity, m => import('./Career/Practice')));
    Navigator.addSettings(new EntitySettings(RoleDefinitionEntity, m => import('./Career/RoleDefinition')));
    Navigator.addSettings(new EntitySettings(CareerPathEntity, m => import('./Career/CarrerPath')));
    Navigator.addSettings(new EntitySettings(RoleAssignmentEntity, m => import('./Career/RoleAssignment')));

    Operations.addSettings(new EntityOperationSettings(PositionOperation.Delete, {
      
      confirmMessage: eoc => <ConfirmDeletePositionMessage pos={toLite(eoc.entity)} carrerPath={eoc.entity.careerPath} />,
      contextual: {
        confirmMessage: coc => <ConfirmDeletePositionMessage pos={coc.getLite()} />,
      }
    }));

    Operations.addSettings(new EntityOperationSettings(CareerPathOperation.RegeneratePositions, {
      icon: "cogs",
      isVisible: a => false,
      onClick: async eoc => {
        var name = await AutoLineModal.show({
          propertyRoute: PositionEntity.propertyRouteAssert(a => a.name),
          initialValue: eoc.entity.name,
        });

        return name && eoc.defaultClick(name);
      }
    }));
  }
}



function ConfirmDeletePositionMessage(p: { pos: Lite<PositionEntity>, carrerPath?: Lite<CareerPathEntity> }) {

  const globalKey = Cryptography.useGlobalKey(true);

  var carrerPath = p.carrerPath ?? Finder.useInDB(p.pos, PositionEntity.token(a => a.careerPath));

  const [u, reload] = useAPIWithReload(() => carrerPath && usersInPosition(p.pos, carrerPath, globalKey), [carrerPath, globalKey], { avoidReset: true });

  var link = u && u.users.length > 0 && <a href="#" className={classes("badge", u.type == "position" ? "bg-danger" : "bg-warning")} onClick={async e => {
    e.preventDefault();
    if (u) {
      await Finder.explore({
        queryName: UserEntity,
        filterOptions: [{ token: UserEntity.token(a => a.entity), operation: "IsIn", value: u.users }]
      });

      reload();
    }
  }}>{u.users.length}</a>;
  
  return (
    <div>
      <p>
        {
          OperationMessage.PleaseConfirmYouWouldLikeToDelete0FromTheSystem.niceToString().formatHtml(
            <strong>{getToString(p.pos)} ({getTypeInfo(p.pos.EntityType).niceName} {p.pos.id})</strong>)
        }
      </p>
      <p>
        {u == null ? JavascriptMessage.loading.niceToString() :
          u.users.length == 0 ? null :
            u.type == "carrerPath" ? PositionMessage.WarningThisPositionCouldBeReferencedBy0UsersButWeCanNotBeSureWithoutTheGlobalKey.niceToString().formatHtml(link) :
              PositionMessage.WarningThisPositionIsReferencedBy0Users.niceToString().formatHtml(link)
        }
      </p>
    </div>
  );
}

export async function usersInPosition(pos: Lite<PositionEntity>, carrerPath: Lite<CareerPathEntity>, globalKey: CryptoKey | null | undefined | "not-allowed"): Promise<{ type: "position" | "carrerPath", users: Lite<UserEntity>[] }> {
  
  var result = await Finder.getResultTableTyped({
    queryName: UserEntity,
    filterOptions: [{ token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.carrerPath), value: carrerPath }],
  }, {
    user: UserEntity.token(a => a.entity),
    encryptedUserKey: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey),
    encryptedPosition: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedPosition),
  });

  if (!isPermissionAuthorized(UserCareerPermission.ShowGlobalKey))
    return { type: "carrerPath", users: result.map(a => a.user!) };

  if (globalKey == null || globalKey == "not-allowed")
    return { type: "carrerPath", users: result.map(a => a.user!) };

  var users = await Promise.all(result.map(async a => {
    if (a.encryptedUserKey == null || a.encryptedPosition == null)
      return null;

    var userKey = await Cryptography.decryptData(globalKey, a.encryptedUserKey!, "globalKey");
    var userCryptoKey = await Cryptography.getWebCryptoKey(userKey);

    var posId = await Cryptography.decryptData(userCryptoKey, a.encryptedPosition!, "userKey of " + getToString(a.user));

    if (posId == pos.id?.toString())
      return a.user;

    return null;
  }));

  return { type: "position", users: users.notNull() };
}
