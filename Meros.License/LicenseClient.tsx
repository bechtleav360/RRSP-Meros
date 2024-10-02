import * as React from 'react'
import { RouteObject } from 'react-router'
import { Route } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet } from '@framework/Services';
import { Navigator, EntitySettings, ViewPromise } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings, ConstructorOperationSettings, ContextualOperationSettings } from '@framework/Operations'
import { Constructor } from '@framework/Constructor'
import { FetchInState } from '@framework/Lines/Retrieve'
import { QuickLinkClient } from '@framework/QuickLinkClient';
import { LicenseEntity, LicenseOperation, LicenseInvoiceEntity, OptionalLicenseDataEmbedded, LicenseInvoiceOperation, LicenseMessage, LicenseIssuerEntity, LicenseProductEntity } from './Meros.License'
import { ImportComponent } from '@framework/ImportComponent'
import { Lite, MList } from '@framework/Signum.Entities';
import MessageModal from '@framework/Modals/MessageModal';
import AutoLineModal from '@framework/AutoLineModal'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';

export namespace LicenseClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.License", () => import("./Changelog"));
  
    Navigator.addSettings(new EntitySettings(LicenseEntity, a => import('./Templates/Licenses')));
    Navigator.addSettings(new EntitySettings(LicenseInvoiceEntity, a => import('./Templates/LicenseInvoice')));
    Navigator.addSettings(new EntitySettings(LicenseProductEntity, a => import('./Templates/LicenseProduct'), { isViewable: "IsLine" }));
  
    Constructor.registerConstructor(LicenseEntity, props => LicenseEntity.New({ optionalData: OptionalLicenseDataEmbedded.New(), ...props }));
  
    Constructor.registerConstructor(LicenseInvoiceEntity, async props => {
      var license = props?.license ?? await Finder.find(LicenseEntity);
      if (license == null)
        return undefined;
  
      return await Operations.API.constructFromLite(license, LicenseInvoiceOperation.CreateInvoiceFromLicense);
    });
  
    Finder.addSettings({
      queryName: LicenseInvoiceEntity,
      defaultOrders: [{ token: LicenseInvoiceEntity.token(a => a.invoiceDate), orderType: "Descending" }]
    });
  
    Operations.addSettings(new EntityOperationSettings(LicenseOperation.Deactivate, { color: "warning", hideOnCanExecute: false }));
    Operations.addSettings(new EntityOperationSettings(LicenseOperation.Reactivate, { color: "warning", hideOnCanExecute: true }));
  
    Operations.addSettings(new EntityOperationSettings(LicenseOperation.MarkAsAboutToExpire, { isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(LicenseOperation.MarkAsExpired, { isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(LicenseOperation.AutomaticRenew, { isVisible: eoc => false }));
  
    Operations.addSettings(new EntityOperationSettings(LicenseOperation.ManualRenew, {
      color: "info",
      hideOnCanExecute: true,
      onClick: eoc =>
        MessageModal.show({
          title: LicenseMessage.CreateNewInvoice.niceToString(),
          message: LicenseMessage.DoYouWantToCreateANewInvoiceWithTheCurrentExpirationDateAsInvoiceDate.niceToString(),
          style: "info",
          icon: "question",
          buttons: "yes_no"
        }).then(ans => ans && eoc.defaultClick(ans == "yes"))
  
    }));
  
    Operations.addSettings(new EntityOperationSettings(LicenseInvoiceOperation.CreateInvoiceFromLicense, { isVisible: eoc => false }));
    Operations.addSettings(new EntityOperationSettings(LicenseInvoiceOperation.Validate, { color: "info", hideOnCanExecute: true }));
    Operations.addSettings(new EntityOperationSettings(LicenseInvoiceOperation.BackToDraft, { color: "warning", hideOnCanExecute: true }));
  
  }
  
  export module API {
  
  }
}
