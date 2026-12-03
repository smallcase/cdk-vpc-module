import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { NetworkACL } from '../constructs/network';

/**
 * Creates the NACL entries of one direction.
 * Entries without ruleNumber keep the original numbering (100 + position) and construct IDs.
 */
export function addNetworkAclEntries(
  scope: Construct,
  idPrefix: string,
  networkAcl: ec2.INetworkAcl,
  entries: NetworkACL[] | undefined,
  direction: ec2.TrafficDirection,
): void {
  const used = new Set<number>();
  entries?.forEach((entry, index) => {
    const ruleNumber = entry.ruleNumber ?? 100 + index;
    if (!Number.isInteger(ruleNumber) || ruleNumber < 1 || ruleNumber > 32766) {
      throw new Error(`${idPrefix}-${index}: ruleNumber must be an integer from 1 to 32766, got ${ruleNumber}`);
    }
    if (used.has(ruleNumber)) {
      throw new Error(`${idPrefix}: ruleNumber ${ruleNumber} is used twice`);
    }
    used.add(ruleNumber);
    new ec2.NetworkAclEntry(scope, `${idPrefix}-${index}`, {
      ruleNumber,
      cidr: entry.cidr,
      networkAcl,
      traffic: entry.traffic,
      direction,
      ruleAction: entry.ruleAction,
    });
  });
}
