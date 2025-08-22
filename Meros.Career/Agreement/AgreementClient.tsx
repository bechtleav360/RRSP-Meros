import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { AgreementEntity, AgreementMessage,AgreementTargetEntity, AgreementOperation, AgreementState, AgreementTargetEntity, AgreementDownloadModel } from "./Meros.Career.Agreement";
import { Constructor } from "@framework/Constructor";
import { Finder } from "@framework/Finder";
import { UserEntity, UserState } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { EntityOperationContext, EntityOperationSettings, Operations } from "@framework/Operations";
import AutoLineModal from "../../../Framework/Signum/React/AutoLineModal";
import { FontAwesomeIcon, TextAreaLine } from "../../../Framework/Signum/React/Lines";
import { OverlayTrigger, Popover } from "react-bootstrap";
import MessageModal from "../../../Framework/Signum/React/Modals/MessageModal";
import { SendEmailClient } from "../../../Framework/Extensions/Signum.Mailing/Package/SendEmailClient";
import Notify from "../../../Framework/Signum/React/Frames/Notify";
import Agreement from "./Templates/Agreement";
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

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Reject, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "rotate-left",
      onClick: (oc) => showRejectModal(oc),
    }));

    Finder.addSettings({
      queryName: AgreementEntity,
      rowAttributes: (row, sc) => {
        const stateDisplay = sc.tryGetRowValue(row, AgreementEntity.token(a => a.entity.state));
        console.log("hi");
        const ags = stateDisplay?.value;
        var className = undefined;
        
        if (ags == null)
          className = undefined;

        else if (ags == "Active")
          className = "text-success";

        else if (ags == "Closed")
          className = "text-warning";

        else if (ags == "Draft")
          className = "text-danger";

        else if (ags == "Rejected")
          className = "text-danger";

        return className ? { className: className } : { className: "className" };
      },
    });
  }

  export function showRejectModal(ctx: EntityOperationContext<AgreementEntity>): Promise<void> {
    var promise = AutoLineModal.show({
      type: { name: "string" },
      modalSize: "md",
      title: ctx.entity.toStr,
      message: <HelpIcon/>,
      allowEmptyValue: false,
      customComponent: alp => <TextAreaLine {...alp} valueHtmlAttributes={{ rows: 5, placeholder: AgreementMessage.LetYourPricipleKnowWhatYouWishToRevise.niceToString() + " ..."}} />,
    }) as Promise<string>;

    promise.then(str => API.sendRejectEmail(ctx.entity.id, str)
      .then(() => { 
        MessageModal.show({
          title: "Info",
          message: AgreementMessage.TheRejectionMessageWasSendToYourPrincipal.niceToString(),
          buttons: "ok",
          icon: "info",
        });
      }));
    return ctx.defaultClick();
}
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


  export function HelpIcon(): React.JSX.Element {
    const popover = (
      <Popover id="popover-basic" style={{ "--bs-popover-max-width": "unset" } as React.CSSProperties}>
        <Popover.Body>
          <ul className="ps-3">
            <li style={{ whiteSpace: "nowrap" }}>{AgreementMessage.HelpTextRejectionComment.niceToString()}</li>
          </ul>
        </Popover.Body>
      </Popover>
    );

    return (
      <OverlayTrigger trigger="hover" placement="bottom-start" overlay={popover} >
        <span>{AgreementMessage.AddAComment.niceToString()}<a href="#" className="mx-2"><FontAwesomeIcon icon="info-circle" title="syntax" className="me-1" /></a></span>
      </OverlayTrigger>
    );

  }

  export namespace API {
    export function sendRejectEmail(agreementId: string | number | undefined, message: string): Promise<void> {
      return ajaxPost({ url: "/api/career/rejectionEmail/" + agreementId }, message);
    }
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}

    export function downloadAgreementAsZip(model: AgreementDownloadModel[]): Promise<void> {
      return ajaxPostRaw({ url: "/api/Agreement/export" }, model).then(res => saveFile(res));
    }
  }
}
