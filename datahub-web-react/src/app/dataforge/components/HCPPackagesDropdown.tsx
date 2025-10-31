import { message, Select, Typography } from 'antd';
import React, { useMemo } from 'react';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../../types.generated';
import SelectArrow from '../../../images/select-icon-light.svg';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';

interface HCPPackagesProps {
    readOnly: boolean;
    onChange?: OnChangeHandler;
    value?: any;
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
export const HCPPackages = ({ readOnly, onChange, value }: HCPPackagesProps): JSX.Element => {
    const handlePackageChange = (pkg) => {
        onChange?.(pkg);
    };

    const hcpPackageOptionData: JSX.Element[] = [];
    const { Option } = Select;

    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: '/q parentNode: Package',
                start: 0,
                count: 10000,
            },
        },
    });
    const me = useGetAuthenticatedUser();
    const isTestingPackageVisible = (me && me?.platformPrivileges?.enableTestingPackage) || false;
    const packageListResults = isTestingPackageVisible
        ? data?.search?.searchResults
        : data?.search?.searchResults?.filter((testing) => testing.entity.urn !== 'urn:li:glossaryTerm:Package.Testing');

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching HCP Packages: ${error.message}`, 5);
        }
    }, [loading, error]);

    let hcpPackages: GlossaryTerm[]=[];
    const packages: string[] = [];
    if (loading) {
        hcpPackages = [{}, {}, {}, {}, {}] as GlossaryTerm[];
    } else if (data?.search && !error) {
        hcpPackages = packageListResults?.map((r) => r.entity as GlossaryTerm) || [];
        hcpPackages.forEach((hcpPackage, _) => {
            if (hcpPackage?.parentNodes?.count === 2) {
                const name = hcpPackage?.properties?.name;
                packages.push(toTitleCase(name));
            }
        });
        packages.sort((a, b) => a?.localeCompare(b));
    }

    packages.forEach((pkg) => {
        const packageOption = (
            <Option key={pkg} value={pkg}>
                {pkg}
            </Option>
        );
        hcpPackageOptionData.push(packageOption);
    });

    return (
        <>
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            {!loading && !error && (
                <>
                    <Select
                        size="large"
                        className="new-input-box"
                        placeholder="Please select"
                        disabled={readOnly}
                        onChange={handlePackageChange}
                        value={value}
                        suffixIcon={<img src={SelectArrow} alt="select" />}
                        allowClear
                    >
                        {hcpPackageOptionData}
                    </Select>
                </>
            )}
        </>
    );
};

interface OnChangeHandler {
    (e): void;
}