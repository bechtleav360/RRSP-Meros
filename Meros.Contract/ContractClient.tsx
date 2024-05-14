import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings, ViewPromise } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings, ConstructorOperationSettings, ContextualOperationSettings } from '@framework/Operations'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import { ContractEntity, ContractOperation, ContractStatus } from './Meros.Contract';

export namespace ContractClient {
  
  export function start(options: { routes: RouteObject[] }) {
  
    ChangeLogClient.registerChangeLogModule("Meros.Contract", () => import("./Changelog"));

    Navigator.addSettings(new EntitySettings(ContractEntity, a => import('./Templates/Contract')));
 

    Operations.addSettings(new EntityOperationSettings(ContractOperation.Deactivate, { color: "warning", hideOnCanExecute: false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.Reactivate, { color: "warning", hideOnCanExecute: true }));
  
    Operations.addSettings(new EntityOperationSettings(ContractOperation.MarkAsAboutToExpire, { isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.MarkAsExpired, { isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(ContractOperation.AutomaticRenew, { isVisible: eoc => false }));
  
    //Operations.addSettings(new EntityOperationSettings(ContractOperation.ManualRenew, {
    //  color: "info",
    //  hideOnCanExecute: true,
    //  onClick: eoc =>
    //    MessageModal.show({
    //      title: LicenseMessage.CreateNewInvoice.niceToString(),
    //      message: LicenseMessage.DoYouWantToCreateANewInvoiceWithTheCurrentExpirationDateAsInvoiceDate.niceToString(),
    //      style: "info",
    //      icon: "question",
    //      buttons: "yes_no"
    //    }).then(ans => ans && eoc.defaultClick(ans == "yes"))

    //}));

    Finder.registerPropertyFormatter(ContractEntity.tryPropertyRoute(a => a.status), new Finder.CellFormatter((a, ctx) => !a ? undefined :
      <ColorCircle status={a} />, false));


  }

  export function ColorCircle(p: { status: ContractStatus | undefined }) {

    return (<div className="rounded-circle"
      style={{
        width: "20px",
        height: "20px",
        marginLeft: "auto",
        marginRight: "auto",
        backgroundColor: "green"
      }}
    />);

  }
  
  export module API {
  
  }
}
