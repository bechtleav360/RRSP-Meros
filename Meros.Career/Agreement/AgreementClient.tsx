import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { AgreementEntity, AgreementMessage, AgreementOperation, AgreementState, AgreementTargetEntity, AgreementDownloadModel, AgreementPermission } from "./Meros.Career.Agreement";
import { Constructor } from "@framework/Constructor";
import { Finder } from "@framework/Finder";
import { UserEntity, UserState } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationContext, EntityOperationSettings, Operations } from "@framework/Operations";
import AutoLineModal from "../../../Framework/Signum/React/AutoLineModal";
import { FontAwesomeIcon, TextAreaLine } from "../../../Framework/Signum/React/Lines";
import { OverlayTrigger, Popover } from "react-bootstrap";
import MessageModal from "../../../Framework/Signum/React/Modals/MessageModal";
import { SendEmailClient } from "../../../Framework/Extensions/Signum.Mailing/Package/SendEmailClient";
import Notify from "../../../Framework/Signum/React/Frames/Notify";
import Agreement from "./Templates/Agreement";
import { Lite, getMixin } from "@framework/Signum.Entities";
import { ajaxPost, ajaxPostRaw, saveFile } from "../../../Framework/Signum/React/Services";
import { newLite } from "@framework/Reflection";
import { AuthClient } from "../../../Framework/Extensions/Signum.Authorization/AuthClient";
import { isPermissionAuthorized } from '@framework/AppContext'
import { LinkButton } from '@framework/Basics/LinkButton';
import { UserCareerMixin } from "../Meros.Career";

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
    Operations.addSettings(new EntityOperationSettings(AgreementOperation.AcceptByTalent, {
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

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.AcceptByPrincipal, {
      hideOnCanExecute: true,
      color: "success",
      icon: "check-square",
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.GeneratePDFDocument, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        onClick: async coc => {
          var e = await Operations.API.executeLite(coc.context.lites[0], coc.operationInfo.key);
          Operations.notifySuccess();
          Navigator.view(e);
        }
      },
      contextualFromMany: {
        isVisible: () => true,
        onClick: async coc => {
          var report = await Operations.API.executeMultiple(coc.context.lites, coc.operationInfo.key, {});
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
        }
      }
    }));

    Finder.addSettings({
      queryName: AgreementEntity,
      rowAttributes: (row, sc) => {
        const stateDisplay = sc.tryGetRowValue(row, AgreementEntity.token(a => a.entity.state));
        const ags = stateDisplay?.value;
        var className = undefined;

        className = (ags == null) ? undefined : (ags == "Active" || ags == "Closed") ? "" : (ags == "Draft") ? "table-active" : (ags == "Rejected") ? "table-warning" : undefined;

        return className ? { className: className } : { className: "" };
      },
    });
  }

  export function showRejectModal(ctx: EntityOperationContext<AgreementEntity>): Promise<void> {
    return AutoLineModal.show({
      type: { name: "string" },
      modalSize: "md",
      title: ctx.entity.toStr,
      message: <HelpIcon />,
      allowEmptyValue: false,
      customComponent: alp => <TextAreaLine {...alp} valueHtmlAttributes={{ rows: 5, placeholder: AgreementMessage.LetYourPricipleKnowWhatYouWishToRevise.niceToString() + " ..." }} />,
    }).then(promise => {
      if (promise != undefined) {
        API.sendRejectEmail(ctx.entity.id, promise)
          .then(() => {
            MessageModal.show({
              title: "Info",
              message: AgreementMessage.TheRejectionMessageWasSendToYourPrincipal.niceToString(),
              buttons: "ok",
              icon: "info",
            });
          });
        return ctx.defaultClick();
      }
    });
    }
    Finder.ButtonBarQuery.onButtonBarElements.push(ctx => {
      if (ctx.findOptions.queryKey != AgreementEntity.typeName)
        return undefined;
      if (!isPermissionAuthorized(AgreementPermission.ShowAgreementDownload))
        return undefined;
    
      return (
        {
          order: -1,
          button: <button className="btn btn-success ms-2"
            onClick={e => {
              e.preventDefault();
              Navigator.view(AgreementDownloadModel.New(), {
                title: AgreementMessage.DownloadSelection.niceToString(),
                modalSize: "md"
              }).then(adm => API.downloadAgreementAsZip(adm));
            }}>
            <FontAwesomeIcon icon="file-text" />  {AgreementMessage.Download.niceToString()}
          </button>
        }
      );
    });


  export function HelpIcon(): React.JSX.Element {
    const popover = (
      <Popover id="popover-basic" style={{ "--bs-popover-max-width": "30%" } as React.CSSProperties}>
        <Popover.Body>
          <ul className="ps-3">
            <span>{AgreementMessage.HelpTextRejectionComment.niceToString()}</span>
          </ul>
        </Popover.Body>
      </Popover>
    );

    return (
      <OverlayTrigger
        trigger="hover"
        placement="bottom-start"
        overlay={popover}
        container={document.querySelector(".modal") as HTMLElement | null}>

        <span>
          {AgreementMessage.AddAComment.niceToString()}
          <LinkButton title={AgreementMessage.HelpTextRejectionComment.niceToString()} className="mx-2">
            <FontAwesomeIcon icon="info-circle" title="syntax" className="me-1" />
          </LinkButton>
        </span>
      </OverlayTrigger>
    );

  }

  export namespace API {
    export function sendRejectEmail(agreementId: string | number | undefined, message: string): Promise<void> {
      return ajaxPost({ url: "/api/career/rejectionEmail/" + agreementId }, message);
    }

    export function downloadAgreementAsZip(model: AgreementDownloadModel | undefined): Promise<void> {
      return ajaxPostRaw({ url: "/api/Agreement/export" }, model).then(res => saveFile(res));
    }
  }
}
