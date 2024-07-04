import { JavascriptMessage } from '@framework/Signum.Entities';
import React from 'react';
import { downloadFile } from '@extensions/Signum.Files/Components/FileDownloader';
import { useAPI } from '@framework/Hooks';
import { TypeContext } from '@framework/Lines';
import { LicenseEntity, LicenseMessage } from '../Meros.License';

function toBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
  

export default function DocumentRenderer(p: { ctx: TypeContext<LicenseEntity> }): React.JSX.Element {

  const base64 = useAPI(() =>
    p.ctx.value.investmentRequest!.binaryFile ? Promise.resolve("data:application/pdf;base64," + p.ctx.value.investmentRequest!.binaryFile) : 
    downloadFile(p.ctx.value.investmentRequest!).then(res => res.blob()).then(blob => toBase64(blob)), [p.ctx.value.investmentRequest]); 
  const ctx = p.ctx;

  if (ctx.value.investmentRequest) {
    if (base64 == undefined)
      return <div>{JavascriptMessage.loading.niceToString()}</div>;

    return (
      <object data={base64} type="application/pdf" style={{ width: "100%", height: "100vh"}}>
        <embed src={base64} type="application/pdf" />
      </object>
    );
  }
  return (<div>{LicenseMessage.ThereIsCurrentlyNoInvestmentRequestToShow.niceToString()}</div>);
}
