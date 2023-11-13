import * as React from 'react'
import { RouteObject } from 'react-router'
import { Route } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet } from '@framework/Services';
import { EntitySettings, ViewPromise } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import { EntityOperationSettings, ConstructorOperationSettings, ContextualOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import * as Constructor from '@framework/Constructor'
import { FetchInState } from '@framework/Lines/Retrieve'
import * as QuickLinks from '@framework/QuickLinks';
import { LicenseEntity, LicenseOperation, LicenseInvoiceEntity, OptionalLicenseDataEmbedded, LicenseInvoiceOperation, LicenseMessage, LicenseIssuerEntity, LicenseProductEntity } from './Meros.License'
import { ImportComponent } from '@framework/ImportComponent'
import { Lite, MList } from '@framework/Signum.Entities';
import MessageModal from '@framework/Modals/MessageModal';
import AutoLineModal from '@framework/AutoLineModal'
import { registerChangeLogModule } from '@framework/Basics/ChangeLogClient';

export function start(options: { routes: RouteObject[] }) {

  registerChangeLogModule("License module", () => import("./Changelog"));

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
