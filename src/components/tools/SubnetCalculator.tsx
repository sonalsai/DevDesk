import React, { useState } from 'react';
import { subnetInfo } from '@/services/subnet';
import { ToolLayout } from '../common/ToolLayout';
import { ErrorNote, Field, ToolPanel, ValueRow } from '../common/ToolParts';

export const SubnetCalculator: React.FC = () => {
  const [text, setText] = useState('192.168.1.10/24');
  const info = subnetInfo(text);

  return (
    <ToolLayout toolId="subnet-calculator" title="Subnet Calculator" description="Work out the range, mask and number of addresses of an IPv4 network.">
      <ToolPanel title="Network">
        <div className="tool-form">
          <Field label="IPv4 address with its size or mask">
            <input type="text" value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!info && text.trim() !== ''} placeholder="192.168.1.10/24 or 192.168.1.10 255.255.255.0" spellCheck={false} autoComplete="off" />
          </Field>
          {!info && text.trim() && <ErrorNote>Write an IPv4 address and a size from 0 to 32, such as 10.0.0.0/8.</ErrorNote>}
        </div>
      </ToolPanel>
      {info && (
        <section className="tool-panel" aria-label="Results">
          <div className="value-rows">
            <ValueRow label="Network" value={`${info.network}/${info.prefix}`} />
            <ValueRow label="Mask" value={info.mask} />
            <ValueRow label="First address" value={info.first} />
            <ValueRow label="Last address" value={info.last} />
            <ValueRow label="Broadcast" value={info.prefix < 31 ? info.broadcast : ''} />
            <ValueRow label="Wildcard" value={info.wildcard} />
            <ValueRow label="For devices" value={info.usable.toLocaleString('en-US')} />
            <ValueRow label="All addresses" value={info.total.toLocaleString('en-US')} />
            <ValueRow label="Kind" value={info.scope} />
          </div>
        </section>
      )}
    </ToolLayout>
  );
};
