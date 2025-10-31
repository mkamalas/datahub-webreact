import React from 'react';
import { Select } from 'antd';
import { GlossaryTerm } from '../../../types.generated';
import { GetSubpackageNameFromTermForFilter } from '../shared';
import SelectArrow from '../../../images/select-icon-light.svg';

interface OnChangeHandler {
    (e): void;
}

interface HCPSubpackagesProps {
    readOnly: boolean;
    onChange?: OnChangeHandler;
    value?: any;
    hcpPackage: any;
    subPackages: GlossaryTerm[];
}
const toTitleCase = (text) => {
    const CapitalizedWords = [] as string[];

    if (text && text.length > 0) {
        const words = text.split('_');
        words.forEach((element) => {
            CapitalizedWords.push(element[0].toUpperCase() + element.slice(1, element.length));
        });
    }
    return CapitalizedWords.join(' ');
};
export const HCPSubPackages = ({
    subPackages,
    hcpPackage,
    readOnly,
    onChange,
    value,
}: HCPSubpackagesProps): JSX.Element => {
    const handleSubPackageChange = (subPkg) => {
        onChange?.(subPkg);
    };

    const hcpSubPackageOptionData: JSX.Element[] = [];
    const { Option } = Select;

    subPackages.forEach((subPkg) => {
        const domainNode = subPkg.parentNodes?.nodes[0];
        const pkg = domainNode?.properties?.name.replaceAll('Subpackage.', '');

        if (hcpPackage && hcpPackage === toTitleCase(pkg)) {
            const sub = GetSubpackageNameFromTermForFilter(subPkg?.properties?.name || subPkg?.name || subPkg?.urn);
            const packageOption = (
                <Option
                    key={JSON.stringify({ urn: subPkg?.urn, name: subPkg?.properties?.name || sub })}
                    value={JSON.stringify({ urn: subPkg?.urn, name: subPkg?.properties?.name || sub })}
                >
                    {sub}
                </Option>
            );
            hcpSubPackageOptionData.push(packageOption);
        }
    });

    return (
        <>
            <Select
                size="large"
                className="new-input-box"
                placeholder="Please select"
                disabled={readOnly}
                onChange={handleSubPackageChange}
                value={value}
                suffixIcon={<img src={SelectArrow} alt="select" />}
            >
                {hcpSubPackageOptionData}
            </Select>
        </>
    );
};
