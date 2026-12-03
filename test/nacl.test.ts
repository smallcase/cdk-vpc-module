import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as mod from '../src/index';

const ALLOW_ALL: mod.NetworkACL = { cidr: ec2.AclCidr.anyIpv4(), traffic: ec2.AclTraffic.allTraffic() };
const SSH_FROM_VPN: mod.NetworkACL = { cidr: ec2.AclCidr.ipv4('10.0.1.0/24'), traffic: ec2.AclTraffic.tcpPort(22), ruleNumber: 80 };
const SSH_DENY: mod.NetworkACL = {
  cidr: ec2.AclCidr.anyIpv4(),
  traffic: ec2.AclTraffic.tcpPort(22),
  ruleNumber: 90,
  ruleAction: ec2.Action.DENY,
};

function build(ingress: mod.NetworkACL[], useNestedStacks: boolean) {
  const app = new cdk.App();
  const stack = new cdk.Stack(app, 'TestStack');
  const network = new mod.Network(stack, 'NETWORK', {
    vpc: { cidr: '10.0.0.0/16', subnetConfiguration: [] },
    useNestedStacks,
    subnets: [
      {
        subnetGroupName: 'Private',
        subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
        cidrBlock: ['10.0.2.0/24', '10.0.3.0/24'],
        availabilityZones: ['ap-south-1a', 'ap-south-1b'],
        ingressNetworkACL: ingress,
        egressNetworkACL: [ALLOW_ALL],
      },
    ],
  });
  const target = useNestedStacks ? (network.node.findChild('PrivateStack') as cdk.NestedStack) : stack;
  return Template.fromStack(target);
}

describe('NACL entries', () => {
  test.each([false, true])('default numbering is unchanged (nested stacks: %s)', (nested) => {
    const t = build([ALLOW_ALL, ALLOW_ALL], nested);
    t.hasResourceProperties('AWS::EC2::NetworkAclEntry', { RuleNumber: 100, RuleAction: 'allow', Egress: false });
    t.hasResourceProperties('AWS::EC2::NetworkAclEntry', { RuleNumber: 101, RuleAction: 'allow', Egress: false });
    t.hasResourceProperties('AWS::EC2::NetworkAclEntry', { RuleNumber: 100, RuleAction: 'allow', Egress: true });
  });

  test.each([false, true])('ruleNumber and ruleAction are applied (nested stacks: %s)', (nested) => {
    const t = build([ALLOW_ALL, SSH_FROM_VPN, SSH_DENY], nested);
    t.hasResourceProperties('AWS::EC2::NetworkAclEntry', { RuleNumber: 100, RuleAction: 'allow', CidrBlock: '0.0.0.0/0' });
    t.hasResourceProperties('AWS::EC2::NetworkAclEntry', {
      RuleNumber: 80, RuleAction: 'allow', CidrBlock: '10.0.1.0/24', PortRange: { From: 22, To: 22 },
    });
    t.hasResourceProperties('AWS::EC2::NetworkAclEntry', {
      RuleNumber: 90, RuleAction: 'deny', CidrBlock: '0.0.0.0/0', PortRange: { From: 22, To: 22 },
    });
  });

  test('a duplicate ruleNumber fails', () => {
    expect(() => build([ALLOW_ALL, { ...SSH_DENY, ruleNumber: 100 }], false)).toThrow(/ruleNumber 100 is used twice/);
  });

  test('an out-of-range ruleNumber fails', () => {
    expect(() => build([{ ...SSH_DENY, ruleNumber: 40000 }], true)).toThrow(/from 1 to 32766/);
  });
});
