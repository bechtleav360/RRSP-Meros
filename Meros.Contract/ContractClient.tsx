import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings, ViewPromise } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import { ContractDocumentEntity, ContractEntity, ContractMessage, ContractOperation, ContractProductEntity, ContractStatus, OptionalProductDataEmbedded, ProductActivationEntity, ProductPhysicalPlaceEmbedded } from './Meros.Contract';
import { Constructor } from '../../Framework/Signum/React/Constructor'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import './Templates/Contract.css';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Lite, toLite } from '@framework/Signum.Entities'
import { DateTime } from 'luxon';
import MessageModal from '../../Framework/Signum/React/Modals/MessageModal'

import { TypeContext } from '@framework/Lines'
import { TypeAllowedBasic, QueryAllowed, PropertyAllowed } from '../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules'
import { UserEntity } from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import { ajaxPost } from '../../Framework/Signum/React/Services'

export namespace ContractClient {

  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Contract", () => import("./Changelog"));

    Navigator.addSettings(new EntitySettings(ContractEntity, a => import('./Templates/Contract'), {avoidPopup: true}));
    Constructor.registerConstructor(ContractEntity, props => ContractEntity.New({ optionalData: OptionalProductDataEmbedded.New(), ...props }));
    Navigator.addSettings(new EntitySettings(ContractProductEntity, a => import('./Templates/ContractProduct')));
    Constructor.registerConstructor(ContractProductEntity, props => ContractProductEntity.New({ physicalPlace: ProductPhysicalPlaceEmbedded.New(), ...props }));
    Navigator.addSettings(new EntitySettings(ProductActivationEntity, a => import('./Templates/ProductActivation'), { modalSize: "xs" }));


    Navigator.addSettings(new EntitySettings(ContractDocumentEntity, a => import('./Templates/ContractDocument')));
    Constructor.registerConstructor(ContractDocumentEntity, props => ContractDocumentEntity.New({ user: toLite(AuthClient.currentUser()), uploadDate: DateTime.now().toString(), ...props }));

    Operations.addSettings(new EntityOperationSettings(ContractOperation.Deactivate, { color: "warning", hideOnCanExecute: false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.Activate, { color: "primary", hideOnCanExecute: false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.Reactivate, { color: "warning", hideOnCanExecute: true }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.Draft, { color: "primary", text: () => ContractMessage.SaveAsDraft.niceToString() }));

    Operations.addSettings(new EntityOperationSettings(ContractOperation.MarkAsAboutToExpire, { color: "danger", isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.MarkAsExpired, { color: "danger", isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.AutomaticRenew, { isVisible: eoc => false }));

    Operations.addSettings(new EntityOperationSettings(ContractOperation.ManualRenew, {
      color: "info",
      hideOnCanExecute: true,
      isVisible: eoc => eoc.entity.renewType == "ManualRenew",
      onClick: eoc =>
        MessageModal.show({
          title: ContractMessage.ManualRenew.niceToString(),
          message: ContractMessage.HaveYouChangedTheOrderDateAfterTheManualRenew.niceToString(),
          style: "warning",
          icon: "question",
          buttons: "yes_no"
        }).then(ans => (ans && ans == "yes") ? eoc.defaultClick() : undefined)
    }));

    Finder.registerPropertyFormatter(ContractEntity.tryPropertyRoute(a => a.status), new Finder.CellFormatter((a, ctx) => !a ? undefined :
      <ColorBadge status={a} />, false));
  }

  export function ColorBadge(p: { status: ContractStatus | undefined }): React.JSX.Element {
    let color = p.status == ContractStatus.value("Active") ? "#198754" :
      p.status == ContractStatus.value("Draft") ? "#454545" :
        p.status == ContractStatus.value("Expired") ? "#DC3545" :
          p.status == ContractStatus.value("Deactivated") ? "#6C757D" :
            p.status == ContractStatus.value("AboutToExpire") ? "#FFC107" : "grey";

    let badge = p.status == ContractStatus.value("Active") ? <FontAwesomeIcon aria-hidden={true} icon="check-circle" /> :
      p.status == ContractStatus.value("Draft") ? <FontAwesomeIcon aria-hidden={true} icon="pencil" /> :
        p.status == ContractStatus.value("Expired") ? <FontAwesomeIcon aria-hidden={true} icon="xmark-circle" /> :
          p.status == ContractStatus.value("Deactivated") ? <FontAwesomeIcon aria-hidden={true} icon="circle-stop" /> :
            p.status == ContractStatus.value("AboutToExpire") ? <FontAwesomeIcon aria-hidden={true} icon="clock" /> : <></>;

    return (
      <div className="rounded-badge-contract" style={{ backgroundColor: color, }} >
        <span>
          {p.status} {badge}
        </span>
      </div>
    );

  }

  export module API {
    export function updateByLastUser(contract: Lite<ContractEntity>): Promise<string | null> {
      return ajaxPost({ url: "api/contract/updateByLastUser" }, contract);
    }
  }
}
