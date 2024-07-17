import * as React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { Finder } from "@framework/Finder";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import {
  CareerPathEntity, CareerPathLevelEntity, CareerPathOperation, OrganizationalUnitEntity,
  PositionMessage, PracticeEntity, RoleAssignmentEntity, RoleDefinitionEntity,
  SalaryLevelEntity,
  SkillEntity,
  UserCareerMixin, UserCareerPermission
} from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { Cryptography } from "./Career/Cryptography";
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from "@framework/Signum.Entities";
import { isPermissionAuthorized } from "@framework/AppContext";
import { PermissionSymbol } from "@framework/Signum.Basics";
import MessageModal from "@framework/Modals/MessageModal";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { useAPI, useAPIWithReload } from "@framework/Hooks";
import { getTypeInfo, newLite } from "@framework/Reflection";
import { classes } from "@framework/Globals";
import AutoLineModal from "@framework/AutoLineModal";
import { AuthClient } from "@extensions/Signum.Authorization/AuthClient";
import ErrorModal from "@framework/Modals/ErrorModal";
import { EntityLink } from "@framework/Search";
import { Constructor } from "@framework/Constructor";

export namespace CareerClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(OrganizationalUnitEntity, m => import('./Career/OrganizationalUnit')));
    Navigator.addSettings(new EntitySettings(SalaryLevelEntity, m => import('./Career/SalaryLevel'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(PracticeEntity, m => import('./Career/Practice')));
    Navigator.addSettings(new EntitySettings(RoleDefinitionEntity, m => import('./Career/RoleDefinition')));
    Navigator.addSettings(new EntitySettings(CareerPathEntity, m => import('./Career/CareerPath'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(CareerPathLevelEntity, m => import('./Career/CareerPathLevel')));
    Navigator.addSettings(new EntitySettings(RoleAssignmentEntity, m => import('./Career/RoleAssignment')));

    Constructor.registerConstructor(SkillEntity, props => SkillEntity.New({ numLevels: 5, ...props }));

    Operations.addSettings(new EntityOperationSettings(CareerPathOperation.RegenerateLevels, {
      icon: "cogs",
      isVisible: a => false,
    }));

    Finder.registerPropertyFormatter(UserEntity.mixinPropertyRouteAssert(UserCareerMixin, a => a.encryptedSalaryLevel), new Finder.CellFormatter((cell, ctx, token) => {
      return (
        <SalaryLevelRenderer user={ctx.row.entity as Lite<UserEntity>}
          encryptedSalaryLevel={cell}
          encryptedUserKey={ctx.searchControl?.tryGetRowValue(ctx.row, UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey))}
        />
      );
    }, false));
  }
}

export function SalaryLevelRenderer(p: {
  user: Lite<UserEntity>,
  encryptedSalaryLevel: string | null | undefined,
  encryptedUserKey: { value: string | null | undefined } | undefined,
}): string | React.JSX.Element | null {

  const globalKey = Cryptography.useGlobalKey(false);
  const userKey = Cryptography.useUserKey();
  const isCurrentUser = is(AuthClient.currentUser(), p.user);
  
  const decryptedUserKey = useAPI(async (signal) => {

    if (p.encryptedUserKey?.value == null)
      return "NoEncryptedUserKeyTokenFound";

    if (globalKey == null || globalKey == "not-allowed")
      return null;

    var userKey = await Cryptography.decryptData(globalKey, p.encryptedUserKey!.value, "globalKey");

    return await Cryptography.getWebCryptoKey(userKey);
  }, [globalKey, p.encryptedUserKey], { avoidReset : true });


  const globalKeyPermission = isPermissionAuthorized(UserCareerPermission.ShowGlobalKey);
  const finalUserKey = globalKeyPermission ? decryptedUserKey :
    isCurrentUser ? userKey : null;

  const position = useAPI(async signal => {

    if (p.encryptedSalaryLevel == null)
      return null;

    if (finalUserKey == null)
      return "••••";

    if (finalUserKey == "NoEncryptedUserKeyTokenFound")
      return finalUserKey;

    var positionId = await Cryptography.decryptData(finalUserKey!, p.encryptedSalaryLevel, "userKey");

    var lite = newLite(SalaryLevelEntity, positionId);
    try {
      await Navigator.API.fillLiteModels(lite);
    } catch (e) {
      await ErrorModal.showErrorModal(e);
    }
    return lite;
  }, [finalUserKey, p.encryptedSalaryLevel], { avoidReset: true });

  if (p.encryptedSalaryLevel == null)
    return null;

  if (position == "NoEncryptedUserKeyTokenFound")
    return position;

  return (
    <div>
      <span>{position == null ? null : typeof position == "string" ? position : <EntityLink lite={position} />}</span>
      {isPermissionAuthorized(UserCareerPermission.ShowGlobalKey) && !globalKey && <a href="#" className={classes("ms-1", globalKey && "disabled")}
        onClick={e => { e.preventDefault(); !globalKey && Cryptography.askGlobalKey(); }}>
        <FontAwesomeIcon icon={"lock-open"} />
      </a>
      }
    </div>
  );
}
