import * as React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { Finder } from "@framework/Finder";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import {
  CareerPathEntity, CareerPathOperation, CareerSkillGroupStepEntity, OrganizationalUnitEntity,
  PositionMessage, PracticeEntity, RoleAssignmentEntity, RoleDefinitionEntity,
  SalaryRangeEntity, SkillEntity, UserCareerMixin, UserCareerPermission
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
import { skillsPromiseCache } from "./Skills/SkillLevel";

export namespace CareerClient {
  
  export const careerSteps = [1, 2, 3, 4, 5, 6, 7];

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(OrganizationalUnitEntity, m => import('./Career/OrganizationalUnit')));
    Navigator.addSettings(new EntitySettings(SalaryRangeEntity, m => import('./Career/SalaryRange')));
    Navigator.addSettings(new EntitySettings(PracticeEntity, m => import('./Career/Practice')));
    Navigator.addSettings(new EntitySettings(RoleDefinitionEntity, m => import('./Career/RoleDefinition')));
    Navigator.addSettings(new EntitySettings(CareerPathEntity, m => import('./Career/CareerPath'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(CareerSkillGroupStepEntity, m => import('./Career/CareerSkillGroupStep')));
    Navigator.addSettings(new EntitySettings(RoleAssignmentEntity, m => import('./Career/RoleAssignment')));

    Finder.addSettings({
      queryName: OrganizationalUnitEntity,
      defaultOrders: [
        { token: OrganizationalUnitEntity.token(a => a.entity.order), orderType: "Ascending" },
        { token: OrganizationalUnitEntity.token(a => a.id), orderType: "Ascending" },
      ]
    })

    Finder.addSettings({
      queryName: PracticeEntity,
      defaultOrders: [
        { token: PracticeEntity.token(a => a.entity.order), orderType: "Ascending" },
        { token: PracticeEntity.token(a => a.id), orderType: "Ascending" },
      ]
    })

    Finder.addSettings({
      queryName: CareerPathEntity,
      defaultOrders: [
        { token: CareerPathEntity.token(a => a.entity.order), orderType: "Ascending" },
        { token: CareerPathEntity.token(a => a.id), orderType: "Ascending" },
      ]
    });

    Navigator.registerEntityChanged(SkillEntity, () => skillsPromiseCache.clear());
   
  }
}
