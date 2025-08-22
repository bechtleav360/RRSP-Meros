import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { AgreementDownloadModel, AgreementEntity, AgreementOperation, AgreementTargetEntity } from "./Meros.Career.Agreement";
import { Constructor } from "@framework/Constructor";
import { Finder } from "@framework/Finder";
import { UserEntity, UserState } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { FontAwesomeIcon } from "../../../Framework/Signum/React/Lines";
import { Lite } from "@framework/Signum.Entities";
import { ajaxPost, ajaxPostRaw, saveFile } from "../../../Framework/Signum/React/Services";

export namespace AgreementClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(AgreementEntity, m => import('./Templates/Agreement'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(AgreementTargetEntity, undefined, { isViewable: "Never" }));
    
    Constructor.registerConstructor(AgreementEntity, async props => {
      var user = props?.user ?? await Finder.find({
        queryName: UserEntity,
        filterOptions:[
          {token: UserEntity.token(u => u.state), value: UserState.value('Active')},
        ]
      });
  
      if (user == null)
        return undefined; 
      return await Operations.API.constructFromLite(user, AgreementOperation.CreateAgreementFromUser);
    });

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.CreateAgreementFromUser, { isVisible: a => false }));
    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Activate, {
      hideOnCanExecute: true,
      color: "success",
      icon: "arrow-up"
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.BackToDraft, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "undo"
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Close, {
      hideOnCanExecute: true,
      color: "info",
      icon: "box-archive"
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Reopen, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "undo"
    }));

    Finder.ButtonBarQuery.onButtonBarElements.push(ctx => {
      if (ctx.findOptions.queryKey != AgreementEntity.typeName)
        return undefined;

      return (
        {
          order: -1,
          button: <button className="btn btn-success ms-2"
            onClick={e => {
              e.preventDefault();
              Navigator.view(AgreementDownloadModel.New(), {
                title: "Download Selection",
                modalSize: "md"
              }).then(adm => API.downloadAgreementAsZip(adm));
            }}>
            <FontAwesomeIcon icon="file-excel" /> Download
          </button>
        }
      );
    });

  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}

    export function downloadAgreementAsZip(model: AgreementDownloadModel[]): Promise<void> {
      return ajaxPostRaw({ url: "/api/Agreement/export" }, model).then(res => saveFile(res));
    }
  }
}
