import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { HistoricalAgreementEntity } from "../Meros.Career.HistoricalAgreement";

export namespace HistoricalAgreementClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(HistoricalAgreementEntity));
  }
}
